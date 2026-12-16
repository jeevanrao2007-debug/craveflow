import express, { Request, Response, NextFunction } from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import fs from "fs/promises";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { RESTAURANTS, PROMO_OFFERS } from "./src/data/mockData";
import type { Address, Order, OrderStatus, Restaurant, Review, SavedCard, User } from "./src/types";

dotenv.config({ path: path.join(process.cwd(), ".env.local") });
dotenv.config();

const USERS_FILE = path.join(process.cwd(), "users.json");
const DB_FILE = path.join(process.cwd(), "db.json");
const COOKIE_NAME = "craveflow_session";

interface StoredUser extends User {
  password: string;
  phone: string;
}

interface DatabaseSchema {
  sessionSecret: string;
  restaurants: Restaurant[];
  orders: Order[];
  reviews: Review[];
}

interface AuthenticatedRequest extends Request {
  authUser?: StoredUser;
}

const RIDERS = [
  {
    name: "Marcus Vance",
    rating: 4.95,
    image: "https://api.dicebear.com/7.x/avataaars/svg?seed=MarcusVance",
    vehicle: "Electric Courier Bike",
  },
  {
    name: "Elena Rostova",
    rating: 4.92,
    image: "https://api.dicebear.com/7.x/avataaars/svg?seed=ElenaRostova",
    vehicle: "Thermal Smart Scooter",
  },
  {
    name: "Devon Brooks",
    rating: 4.88,
    image: "https://api.dicebear.com/7.x/avataaars/svg?seed=DevonBrooks",
    vehicle: "CraveFlow Express EV",
  },
];

let writeQueue = Promise.resolve();
function enqueueWrite<T>(fn: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(fn, fn);
  writeQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

async function readUsers(): Promise<StoredUser[]> {
  try {
    const raw = await fs.readFile(USERS_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeUsers(users: StoredUser[]): Promise<void> {
  await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2));
}

async function readDb(): Promise<DatabaseSchema> {
  const raw = await fs.readFile(DB_FILE, "utf-8");
  return JSON.parse(raw);
}

async function writeDb(db: DatabaseSchema): Promise<void> {
  await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2));
}

function sanitizeUser(user: StoredUser): User {
  const { password: _pw, ...safe } = user;
  return {
    ...safe,
    favorites: safe.favorites || [],
    addresses: safe.addresses || [],
    points: safe.points ?? 0,
    isGold: Boolean(safe.isGold),
  };
}

function parseCookies(cookieHeader?: string): Record<string, string> {
  if (!cookieHeader) return {};
  return cookieHeader.split(";").reduce<Record<string, string>>((acc, pair) => {
    const idx = pair.indexOf("=");
    if (idx === -1) return acc;
    const key = pair.slice(0, idx).trim();
    const val = decodeURIComponent(pair.slice(idx + 1).trim());
    acc[key] = val;
    return acc;
  }, {});
}

function signToken(payload: { userId: string; exp: number }, secret: string): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyToken(token: string, secret: string): { userId: string; exp: number } | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(encoded, "base64url").toString("utf-8"));
    if (!data.userId || typeof data.exp !== "number" || Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

async function ensureSeedData() {
  await enqueueWrite(async () => {
    let users = await readUsers();
    let changedUsers = false;

    const defaultAdminPhone = process.env.ADMIN_SEED_PHONE || "9999999999";
    if (!users.some((u) => u.role === "admin")) {
      const configuredPassword = process.env.ADMIN_SEED_PASSWORD;
      if (configuredPassword || process.env.NODE_ENV !== "production") {
        const rawPassword = configuredPassword || crypto.randomBytes(12).toString("base64url");
        const adminPassword = await bcrypt.hash(rawPassword, 10);
        if (!configuredPassword) {
          console.log(`[CraveFlow] Seeded dev admin -> phone: ${defaultAdminPhone}, password: ${rawPassword}`);
        }
        users.push({
          id: "u-admin-1",
          phone: defaultAdminPhone,
          password: adminPassword,
          name: "Julian Sterling (Admin)",
          email: "admin@craveflow.me",
          avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=JulianAdmin",
          role: "admin",
          isGold: true,
          points: 2400,
          favorites: ["r1", "r2"],
          addresses: [
            {
              id: "addr-1",
              label: "Home",
              street: "124 Skyline Drive, Metro City",
              unit: "Penthouse 4B",
              floor: "4th",
              instructions: "Leave with concierge",
              isDefault: true,
            },
          ],
          savedCard: { brand: "VISA", last4: "4410", label: "Main Debit Card" },
        });
        changedUsers = true;
      }
    }

    users = users.map((u) => {
      if (!u.favorites || !u.addresses) {
        changedUsers = true;
        return {
          ...u,
          favorites: u.favorites || [],
          addresses: u.addresses || [
            {
              id: `addr-${u.id}`,
              label: "Home",
              street: "124 Skyline Drive, Metro City",
              unit: "Apt 4B",
              floor: "4th",
              isDefault: true,
            },
          ],
          savedCard: u.savedCard || { brand: "VISA", last4: "4410", label: "Primary Card" },
        };
      }
      return u;
    });

    if (changedUsers) {
      await writeUsers(users);
    }

    try {
      await fs.access(DB_FILE);
      const existingDb = await readDb();
      let changedDb = false;

      for (const seedRest of RESTAURANTS) {
        const current = existingDb.restaurants.find((r) => r.id === seedRest.id);
        if (!current) {
          existingDb.restaurants.push(seedRest);
          changedDb = true;
        } else {
          const existingItemIds = new Set(current.menu.map((m) => m.id));
          for (const seedItem of seedRest.menu) {
            if (!existingItemIds.has(seedItem.id)) {
              current.menu.push(seedItem);
              changedDb = true;
            }
          }
          for (const cat of seedRest.categories) {
            if (!current.categories.includes(cat)) {
              current.categories.push(cat);
              changedDb = true;
            }
          }
        }
      }

      if (changedDb) {
        await writeDb(existingDb);
      }
    } catch {
      const seedDb: DatabaseSchema = {
        sessionSecret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex"),
        restaurants: RESTAURANTS,
        orders: [
          {
            id: "CF-9021",
            userId: "u-admin-1",
            customerName: "Julian Sterling",
            restaurantId: "r1",
            restaurantName: "L’Artiste Bistro",
            items: [
              {
                ...RESTAURANTS[0].menu[1],
                cartKey: "m2-seed",
                quantity: 1,
                restaurantId: "r1",
                restaurantName: "L’Artiste Bistro",
              },
              {
                ...RESTAURANTS[0].menu[2],
                cartKey: "m3-seed",
                quantity: 1,
                restaurantId: "r1",
                restaurantName: "L’Artiste Bistro",
              },
            ],
            subtotal: 70.5,
            deliveryFee: 0,
            tax: 5.99,
            discount: 0,
            total: 76.49,
            status: "Preparing",
            date: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
            createdAt: new Date(Date.now() - 1000 * 60 * 14).toISOString(),
            statusUpdatedAt: new Date(Date.now() - 1000 * 60 * 6).toISOString(),
            address: "124 Skyline Drive, Penthouse 4B, Metro City",
            paymentSummary: "VISA •••• 4410",
            eta: "18-25 min",
            rider: RIDERS[0],
          },
          {
            id: "CF-8821",
            userId: "u-admin-1",
            customerName: "Julian Sterling",
            restaurantId: "r2",
            restaurantName: "Sakura Zen",
            items: [
              {
                ...RESTAURANTS[1].menu[1],
                cartKey: "m9-seed",
                quantity: 1,
                restaurantId: "r2",
                restaurantName: "Sakura Zen",
              },
            ],
            subtotal: 32.0,
            deliveryFee: 0,
            tax: 2.72,
            discount: 0,
            total: 34.72,
            status: "Completed",
            date: "12 Dec 2026",
            createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
            address: "124 Skyline Drive, Penthouse 4B, Metro City",
            paymentSummary: "VISA •••• 4410",
            eta: "Delivered",
            rated: true,
            rider: RIDERS[1],
          },
        ],
        reviews: [
          {
            id: "rev-1",
            orderId: "CF-8821",
            restaurantId: "r2",
            restaurantName: "Sakura Zen",
            userId: "u-admin-1",
            userName: "Julian Sterling",
            rating: 5,
            comment: "Miso glazed salmon arrived piping hot and impeccably plated.",
            date: "12 Dec 2026",
          },
        ],
      };
      await writeDb(seedDb);
    }
  });
}

function buildLocalRecommendations(query: string, restaurants: Restaurant[]) {
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 1);
  const priceMatch = query.match(/under\s*\$?(\d+)/i) || query.match(/\$(\d+)/);
  const maxPrice = priceMatch ? Number(priceMatch[1]) : null;

  const scored: Array<{
    score: number;
    restaurant: Restaurant;
    item: Restaurant["menu"][number];
    reason: string;
  }> = [];

  for (const restaurant of restaurants) {
    for (const item of restaurant.menu) {
      if (maxPrice !== null && item.price > maxPrice) continue;
      const haystack = [
        item.name,
        item.description,
        item.category,
        ...(item.dietary || []),
        ...(item.tags || []),
        restaurant.name,
        ...restaurant.categories,
      ]
        .join(" ")
        .toLowerCase();

      let score = 0;
      const matched: string[] = [];
      for (const token of tokens) {
        if (haystack.includes(token)) {
          score += item.name.toLowerCase().includes(token) ? 4 : 2;
          matched.push(token);
        }
      }
      if (item.trending || item.bestseller) score += 1;
      if (restaurant.deliveryFee === 0 && query.toLowerCase().includes("free")) score += 3;

      if (tokens.length === 0 || score > 1) {
        scored.push({
          score,
          restaurant,
          item,
          reason:
            matched.length > 0
              ? `Matches "${matched.slice(0, 3).join(", ")}" from ${restaurant.name} (${restaurant.deliveryTime}).`
              : `Top-rated pick from ${restaurant.name} (${restaurant.rating}★).`,
        });
      }
    }
  }

  scored.sort((a, b) => b.score - a.score || b.restaurant.rating - a.restaurant.rating);
  const top = scored.slice(0, 4);

  if (top.length === 0) {
    return {
      mode: "local" as const,
      summary: "I couldn't find an exact match for that constraint, so here are our highest-rated signature dishes instead.",
      recommendations: restaurants.slice(0, 3).map((r) => ({
        itemId: r.menu[0].id,
        restaurantId: r.id,
        reason: `Customer favorite at ${r.name} (${r.deliveryTime}).`,
      })),
    };
  }

  return {
    mode: "local" as const,
    summary: `Found ${top.length} tailored dish${top.length > 1 ? "es" : ""} matching your craving${maxPrice ? ` under $${maxPrice}` : ""}.`,
    recommendations: top.map((entry) => ({
      itemId: entry.item.id,
      restaurantId: entry.restaurant.id,
      reason: entry.reason,
    })),
  };
}

async function startServer() {
  await ensureSeedData();
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json());

  // Attach authenticated user from signed session cookie if present
  app.use(async (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    try {
      const cookies = parseCookies(req.headers.cookie);
      const token = cookies[COOKIE_NAME];
      if (!token) return next();
      const db = await readDb();
      const secret = process.env.SESSION_SECRET || db.sessionSecret;
      const payload = verifyToken(token, secret);
      if (!payload) return next();
      const users = await readUsers();
      const found = users.find((u) => u.id === payload.userId);
      if (found) req.authUser = found;
    } catch {
      // Ignore malformed cookies
    }
    next();
  });

  function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    if (!req.authUser) {
      return res.status(401).json({ error: "Authentication required" });
    }
    next();
  }

  function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    if (!req.authUser) {
      return res.status(401).json({ error: "Authentication required" });
    }
    if (req.authUser.role !== "admin") {
      return res.status(403).json({ error: "Admin access required" });
    }
    next();
  }

  async function setSessionCookie(res: Response, userId: string) {
    const db = await readDb();
    const secret = process.env.SESSION_SECRET || db.sessionSecret;
    const token = signToken({ userId, exp: Date.now() + 1000 * 60 * 60 * 24 * 7 }, secret);
    res.cookie(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 1000 * 60 * 60 * 24 * 7,
      path: "/",
    });
  }

  // Auth Routes
  app.post("/api/register", async (req, res) => {
    try {
      const { phone, password, name } = req.body;
      if (!phone || !password || !name) {
        return res.status(400).json({ error: "Missing required fields" });
      }
      if (String(password).length < 4) {
        return res.status(400).json({ error: "Password must be at least 4 characters" });
      }

      const createdUser = await enqueueWrite(async () => {
        const users = await readUsers();
        if (users.find((u) => u.phone === String(phone).trim())) {
          return null;
        }
        const hashedPassword = await bcrypt.hash(String(password), 10);
        const cleanPhone = String(phone).trim();
        const newUser: StoredUser = {
          id: `u-${Date.now()}`,
          phone: cleanPhone,
          password: hashedPassword,
          name: String(name).trim(),
          email: `${cleanPhone}@craveflow.me`,
          avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(cleanPhone)}`,
          role: "user",
          isGold: false,
          points: 150, // Welcome bonus points
          favorites: [],
          addresses: [
            {
              id: `addr-${Date.now()}`,
              label: "Home",
              street: "124 Skyline Drive, Metro City",
              unit: "Apt 4B",
              floor: "4th",
              isDefault: true,
            },
          ],
          savedCard: { brand: "VISA", last4: "4410", label: "Main Debit Card" },
        };
        users.push(newUser);
        await writeUsers(users);
        return newUser;
      });

      if (!createdUser) {
        return res.status(400).json({ error: "Phone number already registered" });
      }

      await setSessionCookie(res, createdUser.id);
      res.json(sanitizeUser(createdUser));
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/login", async (req, res) => {
    try {
      const { phone, password } = req.body;
      if (!phone || !password) {
        return res.status(400).json({ error: "Missing phone or password" });
      }

      const users = await readUsers();
      const user = users.find((u) => u.phone === String(phone).trim());
      if (!user) {
        return res.status(401).json({ error: "Invalid phone or password" });
      }

      const isMatch = await bcrypt.compare(String(password), user.password);
      if (!isMatch) {
        return res.status(401).json({ error: "Invalid phone or password" });
      }

      await setSessionCookie(res, user.id);
      res.json(sanitizeUser(user));
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/logout", (_req, res) => {
    res.clearCookie(COOKIE_NAME, { path: "/" });
    res.json({ ok: true });
  });

  app.get("/api/auth/me", (req: AuthenticatedRequest, res) => {
    if (!req.authUser) {
      return res.json({ user: null });
    }
    res.json({ user: sanitizeUser(req.authUser) });
  });

  // Profile Routes
  app.patch("/api/profile", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { name, email, addresses, savedCard, toggleFavoriteId } = req.body as {
        name?: string;
        email?: string;
        addresses?: Address[];
        savedCard?: SavedCard;
        toggleFavoriteId?: string;
      };

      const updated = await enqueueWrite(async () => {
        const users = await readUsers();
        const idx = users.findIndex((u) => u.id === req.authUser!.id);
        if (idx === -1) return null;

        const target = { ...users[idx] };
        if (typeof name === "string" && name.trim()) target.name = name.trim();
        if (typeof email === "string" && email.trim()) target.email = email.trim();
        if (Array.isArray(addresses)) target.addresses = addresses;
        if (savedCard && savedCard.last4) target.savedCard = savedCard;
        if (toggleFavoriteId) {
          const favs = new Set(target.favorites || []);
          if (favs.has(toggleFavoriteId)) favs.delete(toggleFavoriteId);
          else favs.add(toggleFavoriteId);
          target.favorites = Array.from(favs);
        }

        users[idx] = target;
        await writeUsers(users);
        return target;
      });

      if (!updated) return res.status(404).json({ error: "User not found" });
      res.json(sanitizeUser(updated));
    } catch (error) {
      console.error("Profile update error:", error);
      res.status(500).json({ error: "Failed to update profile" });
    }
  });

  // Catalog & Offers Routes
  app.get("/api/restaurants", async (_req, res) => {
    const db = await readDb();
    res.json(db.restaurants);
  });

  app.get("/api/restaurants/:id", async (req, res) => {
    const db = await readDb();
    const restaurant = db.restaurants.find((r) => r.id === req.params.id);
    if (!restaurant) return res.status(404).json({ error: "Restaurant not found" });
    const reviews = db.reviews.filter((rv) => rv.restaurantId === restaurant.id);
    res.json({ restaurant, reviews });
  });

  app.get("/api/offers", (_req, res) => {
    res.json(PROMO_OFFERS);
  });

  app.post("/api/restaurants", requireAdmin, async (req, res) => {
    try {
      const { name, description, neighborhood, priceRange, deliveryTime, deliveryFee, categories, tags, image } =
        req.body;
      if (!name || !categories?.length) {
        return res.status(400).json({ error: "Restaurant name and at least one category are required" });
      }
      const created = await enqueueWrite(async () => {
        const db = await readDb();
        const newRestaurant: Restaurant = {
          id: `r-${Date.now()}`,
          name: String(name).trim(),
          description: description || "Chef-driven kitchen delivering curated flavors.",
          neighborhood: neighborhood || "Metro Center",
          rating: 4.8,
          reviews: 1,
          priceRange: priceRange || "$$",
          deliveryTime: deliveryTime || "20-35 min",
          deliveryFee: Number(deliveryFee ?? 2),
          image:
            image ||
            "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&q=80&w=800",
          bannerImage:
            image ||
            "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&q=80&w=1200",
          categories: Array.isArray(categories) ? categories : [String(categories)],
          tags: Array.isArray(tags) && tags.length ? tags : ["New Partner"],
          menu: [],
        };
        db.restaurants.push(newRestaurant);
        await writeDb(db);
        return newRestaurant;
      });
      res.status(201).json(created);
    } catch (error) {
      console.error("Create restaurant error:", error);
      res.status(500).json({ error: "Failed to create restaurant" });
    }
  });

  app.post("/api/restaurants/:id/menu", requireAdmin, async (req, res) => {
    try {
      const { name, description, price, category, image, calories, dietary, allergens } = req.body;
      if (!name || !price || !category) {
        return res.status(400).json({ error: "Dish name, price, and category are required" });
      }
      const updated = await enqueueWrite(async () => {
        const db = await readDb();
        const rest = db.restaurants.find((r) => r.id === req.params.id);
        if (!rest) return null;
        const newItem = {
          id: `m-${Date.now()}`,
          name: String(name).trim(),
          description: description || "Prepared fresh to order.",
          price: Number(price),
          category: String(category).trim(),
          image:
            image ||
            "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=600",
          calories: calories ? Number(calories) : undefined,
          dietary: Array.isArray(dietary) ? dietary : [],
          allergens: Array.isArray(allergens) ? allergens : [],
          trending: true,
        };
        rest.menu.push(newItem);
        await writeDb(db);
        return rest;
      });
      if (!updated) return res.status(404).json({ error: "Restaurant not found" });
      res.status(201).json(updated);
    } catch (error) {
      console.error("Add menu item error:", error);
      res.status(500).json({ error: "Failed to add menu item" });
    }
  });

  app.delete("/api/restaurants/:id/menu/:itemId", requireAdmin, async (req, res) => {
    const updated = await enqueueWrite(async () => {
      const db = await readDb();
      const rest = db.restaurants.find((r) => r.id === req.params.id);
      if (!rest) return null;
      rest.menu = rest.menu.filter((m) => m.id !== req.params.itemId);
      await writeDb(db);
      return rest;
    });
    if (!updated) return res.status(404).json({ error: "Restaurant not found" });
    res.json(updated);
  });

  // Orders Routes
  app.get("/api/orders", requireAuth, async (req: AuthenticatedRequest, res) => {
    const db = await readDb();
    if (req.authUser!.role === "admin") {
      return res.json(db.orders);
    }
    const mine = db.orders.filter((o) => o.userId === req.authUser!.id);
    res.json(mine);
  });

  app.post("/api/orders", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { items, address, promoCode, redeemPoints, paymentSummary } = req.body;
      if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: "Cart cannot be empty" });
      }
      if (!address || !String(address).trim()) {
        return res.status(400).json({ error: "Delivery address is required" });
      }

      const result = await enqueueWrite(async () => {
        const db = await readDb();
        const users = await readUsers();
        const userIdx = users.findIndex((u) => u.id === req.authUser!.id);
        if (userIdx === -1) return { error: "User not found", status: 404 as const };

        const user = users[userIdx];
        const restaurantIds = Array.from(new Set(items.map((i: any) => i.restaurantId).filter(Boolean)));
        const primaryRestaurant = db.restaurants.find((r) => r.id === restaurantIds[0]);

        const subtotal = items.reduce((sum: number, item: any) => {
          const addonsTotal = Array.isArray(item.selectedAddons)
            ? item.selectedAddons.reduce((a: number, ad: any) => a + Number(ad.price || 0), 0)
            : 0;
          return sum + (Number(item.price) + addonsTotal) * Number(item.quantity || 1);
        }, 0);

        let deliveryFee = restaurantIds.reduce((sum, rId) => {
          const rest = db.restaurants.find((r) => r.id === rId);
          return sum + (rest ? rest.deliveryFee : 2.5);
        }, 0);

        if (user.isGold) {
          deliveryFee = 0;
        }

        let discount = 0;
        let appliedPromo: string | undefined;
        if (promoCode) {
          const offer = PROMO_OFFERS.find((p) => p.code === String(promoCode).trim().toUpperCase());
          if (offer && subtotal >= offer.minOrder) {
            appliedPromo = offer.code;
            if (offer.discountType === "percent") {
              const raw = (subtotal * offer.discountValue) / 100;
              discount = offer.maxDiscount ? Math.min(raw, offer.maxDiscount) : raw;
            } else if (offer.discountType === "flat") {
              discount = offer.discountValue;
            } else if (offer.discountType === "free_delivery") {
              deliveryFee = 0;
            }
          }
        }

        // 100 points = $1 off, up to 20% of subtotal
        let pointsRedeemed = 0;
        if (redeemPoints && (user.points || 0) >= 100) {
          const maxPointsValue = subtotal * 0.2;
          const usablePoints = Math.min(user.points || 0, Math.floor(maxPointsValue * 100));
          const roundedPoints = Math.floor(usablePoints / 100) * 100;
          if (roundedPoints >= 100) {
            pointsRedeemed = roundedPoints;
            discount += roundedPoints / 100;
          }
        }

        discount = Math.min(discount, subtotal);
        const taxableBase = Math.max(0, subtotal - discount);
        const tax = Number((taxableBase * 0.085).toFixed(2));
        const total = Number((taxableBase + deliveryFee + tax).toFixed(2));
        const pointsEarned = Math.max(10, Math.floor(total * 2));

        const rider = RIDERS[Math.floor(Math.random() * RIDERS.length)];
        const newOrder: Order = {
          id: `CF-${Math.floor(1000 + Math.random() * 9000)}`,
          userId: user.id,
          customerName: user.name,
          restaurantId: primaryRestaurant?.id || restaurantIds[0],
          restaurantName:
            restaurantIds.length > 1
              ? `${primaryRestaurant?.name || "Multi-Kitchen"} (+${restaurantIds.length - 1})`
              : primaryRestaurant?.name || items[0]?.restaurantName || "CraveFlow Kitchen",
          items,
          subtotal: Number(subtotal.toFixed(2)),
          deliveryFee: Number(deliveryFee.toFixed(2)),
          tax,
          discount: Number(discount.toFixed(2)),
          total,
          promoCode: appliedPromo,
          pointsRedeemed,
          pointsEarned,
          status: "Order Placed",
          date: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
          createdAt: new Date().toISOString(),
          statusUpdatedAt: new Date().toISOString(),
          address: String(address).trim(),
          paymentSummary: paymentSummary || `${user.savedCard?.brand || "VISA"} •••• ${user.savedCard?.last4 || "4410"}`,
          eta: primaryRestaurant?.deliveryTime || "25-35 min",
          rider,
        };

        user.points = Math.max(0, (user.points || 0) - pointsRedeemed + pointsEarned);
        if (user.points >= 2000) user.isGold = true;
        users[userIdx] = user;
        await writeUsers(users);

        db.orders.unshift(newOrder);
        await writeDb(db);

        return { order: newOrder, user: sanitizeUser(user) };
      });

      if ("error" in result) {
        return res.status(result.status).json({ error: result.error });
      }
      res.status(201).json(result);
    } catch (error) {
      console.error("Create order error:", error);
      res.status(500).json({ error: "Failed to create order" });
    }
  });

  app.patch("/api/orders/:id/status", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { status } = req.body as { status: OrderStatus };
      const validStatuses: OrderStatus[] = [
        "Order Placed",
        "Preparing",
        "Out for Delivery",
        "Arrived",
        "Completed",
        "Cancelled",
      ];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ error: "Invalid order status" });
      }

      const result = await enqueueWrite(async () => {
        const db = await readDb();
        const order = db.orders.find((o) => o.id === req.params.id);
        if (!order) return { error: "Order not found", statusCode: 404 as const };

        const isAdmin = req.authUser!.role === "admin";
        if (!isAdmin) {
          if (order.userId !== req.authUser!.id) {
            return { error: "Forbidden", statusCode: 403 as const };
          }
          if (status !== "Cancelled" || !["Order Placed", "Preparing"].includes(order.status)) {
            return { error: "Only active placed/preparing orders can be cancelled", statusCode: 400 as const };
          }
        }

        order.status = status;
        order.statusUpdatedAt = new Date().toISOString();
        if (status === "Completed") order.eta = "Delivered";
        if (status === "Cancelled") order.eta = "Cancelled";
        await writeDb(db);
        return { order };
      });

      if ("error" in result) {
        return res.status(result.statusCode).json({ error: result.error });
      }
      res.json(result.order);
    } catch (error) {
      console.error("Update order status error:", error);
      res.status(500).json({ error: "Failed to update order status" });
    }
  });

  // Reviews
  app.post("/api/reviews", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { orderId, rating, comment } = req.body;
      const numericRating = Number(rating);
      if (!orderId || Number.isNaN(numericRating) || numericRating < 1 || numericRating > 5) {
        return res.status(400).json({ error: "Valid orderId and rating (1-5) are required" });
      }

      const result = await enqueueWrite(async () => {
        const db = await readDb();
        const order = db.orders.find((o) => o.id === orderId);
        if (!order) return { error: "Order not found", statusCode: 404 as const };
        if (order.userId !== req.authUser!.id && req.authUser!.role !== "admin") {
          return { error: "Forbidden", statusCode: 403 as const };
        }

        const restaurantId = order.restaurantId || order.items[0]?.restaurantId;
        const restaurant = db.restaurants.find((r) => r.id === restaurantId);
        if (!restaurant) return { error: "Restaurant not found", statusCode: 404 as const };

        const newReview: Review = {
          id: `rev-${Date.now()}`,
          orderId,
          restaurantId: restaurant.id,
          restaurantName: restaurant.name,
          userId: req.authUser!.id,
          userName: req.authUser!.name,
          rating: numericRating,
          comment: String(comment || "").trim() || "Great experience!",
          date: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
        };

        db.reviews.unshift(newReview);
        order.rated = true;

        const prevTotalScore = restaurant.rating * restaurant.reviews;
        restaurant.reviews += 1;
        restaurant.rating = Number(((prevTotalScore + numericRating) / restaurant.reviews).toFixed(1));

        await writeDb(db);
        return { review: newReview, restaurant };
      });

      if ("error" in result) {
        return res.status(result.statusCode).json({ error: result.error });
      }
      res.status(201).json(result);
    } catch (error) {
      console.error("Review error:", error);
      res.status(500).json({ error: "Failed to submit review" });
    }
  });

  // Admin Overview
  app.get("/api/admin/overview", requireAdmin, async (_req, res) => {
    const db = await readDb();
    const users = (await readUsers()).map(sanitizeUser);
    const nonCancelled = db.orders.filter((o) => o.status !== "Cancelled");
    const totalRevenue = nonCancelled.reduce((sum, o) => sum + o.total, 0);
    const activeOrders = db.orders.filter((o) =>
      ["Order Placed", "Preparing", "Out for Delivery", "Arrived"].includes(o.status)
    );
    const avgRating =
      db.restaurants.length > 0
        ? Number((db.restaurants.reduce((s, r) => s + r.rating, 0) / db.restaurants.length).toFixed(1))
        : 4.8;

    res.json({
      stats: {
        totalRevenue: Number(totalRevenue.toFixed(2)),
        activeOrdersCount: activeOrders.length,
        totalUsers: users.length,
        avgRating,
      },
      orders: db.orders,
      restaurants: db.restaurants,
      users,
      reviews: db.reviews,
    });
  });

  // AI Craving Concierge
  app.post("/api/ai/recommend", async (req, res) => {
    const query = String(req.body?.query || "").trim();
    if (!query) {
      return res.status(400).json({ error: "Please enter what you are craving." });
    }

    const db = await readDb();
    const apiKey = process.env.GEMINI_API_KEY;
    const hasValidKey = Boolean(apiKey && apiKey !== "MY_GEMINI_API_KEY" && apiKey.trim().length > 10);

    if (!hasValidKey) {
      return res.json(buildLocalRecommendations(query, db.restaurants));
    }

    try {
      const ai = new GoogleGenAI({ apiKey });
      const catalog = db.restaurants.map((r) => ({
        restaurantId: r.id,
        name: r.name,
        deliveryTime: r.deliveryTime,
        deliveryFee: r.deliveryFee,
        rating: r.rating,
        menu: r.menu.map((m) => ({
          itemId: m.id,
          name: m.name,
          price: m.price,
          category: m.category,
          dietary: m.dietary || [],
          allergens: m.allergens || [],
          calories: m.calories,
          description: m.description,
        })),
      }));

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: `You are CraveFlow's culinary concierge. Based ONLY on this restaurant catalog JSON, recommend 1 to 4 dishes matching the user's request.\nUser request: "${query}"\nCatalog: ${JSON.stringify(catalog)}`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              recommendations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    itemId: { type: Type.STRING },
                    restaurantId: { type: Type.STRING },
                    reason: { type: Type.STRING },
                  },
                  required: ["itemId", "restaurantId", "reason"],
                },
              },
            },
            required: ["summary", "recommendations"],
          },
        },
      });

      const parsed = JSON.parse(response.text || "{}");
      if (!Array.isArray(parsed.recommendations) || parsed.recommendations.length === 0) {
        return res.json(buildLocalRecommendations(query, db.restaurants));
      }
      return res.json({
        mode: "gemini",
        summary: parsed.summary || "Here are curated picks tailored to your craving.",
        recommendations: parsed.recommendations,
      });
    } catch (error) {
      console.warn("Gemini recommendation fallback triggered:", error);
      return res.json(buildLocalRecommendations(query, db.restaurants));
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
