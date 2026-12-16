import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { AddonOption, CartItem, MenuItem, Order, OrderStatus, PromoOffer, Restaurant, User } from '../types';
import { PROMO_OFFERS, RESTAURANTS } from '../data/mockData';

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'info' | 'error';
}

interface CartOptions {
  selectedAddons?: AddonOption[];
  spiceLevel?: 'Mild' | 'Medium' | 'Hot';
  notes?: string;
  quantity?: number;
}

interface AppState {
  user: User | null;
  restaurants: Restaurant[];
  offers: PromoOffer[];
  cart: CartItem[];
  orders: Order[];
  favorites: string[];
  appliedPromo: string | null;
  toasts: ToastMessage[];
  isConciergeOpen: boolean;
  activeDishModal: { item: MenuItem; restaurant: Restaurant } | null;
  isBootstrapped: boolean;

  bootstrap: () => Promise<void>;
  refreshRestaurants: () => Promise<void>;
  refreshOrders: () => Promise<void>;
  login: (user: User) => void;
  setUser: (user: User | null) => void;
  logout: () => Promise<void>;
  toggleFavorite: (restaurantId: string) => Promise<void>;
  addToCart: (item: MenuItem, restaurant: Restaurant, options?: CartOptions) => void;
  removeFromCart: (cartKey: string) => void;
  updateQuantity: (cartKey: string, quantity: number) => void;
  clearCart: () => void;
  reorderFromOrder: (order: Order) => void;
  applyPromo: (code: string | null) => void;
  placeOrder: (order: Order, updatedUser?: User) => void;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  markOrderRated: (orderId: string) => void;
  notify: (message: string, type?: 'success' | 'info' | 'error') => void;
  dismissToast: (id: string) => void;
  setConciergeOpen: (open: boolean) => void;
  openDishModal: (item: MenuItem, restaurant: Restaurant) => void;
  closeDishModal: () => void;
}

function buildCartKey(itemId: string, restaurantId: string, options?: CartOptions) {
  const addonsKey = (options?.selectedAddons || [])
    .map((a) => a.id)
    .sort()
    .join(',');
  const spiceKey = options?.spiceLevel || '';
  const notesKey = (options?.notes || '').trim().toLowerCase();
  return `${restaurantId}::${itemId}::${addonsKey}::${spiceKey}::${notesKey}`;
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      user: null,
      restaurants: RESTAURANTS,
      offers: PROMO_OFFERS,
      cart: [],
      orders: [],
      favorites: [],
      appliedPromo: null,
      toasts: [],
      isConciergeOpen: false,
      activeDishModal: null,
      isBootstrapped: false,

      bootstrap: async () => {
        try {
          const [meRes, restRes, offersRes] = await Promise.all([
            fetch('/api/auth/me'),
            fetch('/api/restaurants'),
            fetch('/api/offers'),
          ]);

          const updates: Partial<AppState> = { isBootstrapped: true };

          if (restRes.ok) {
            const restaurants = await restRes.json();
            if (Array.isArray(restaurants) && restaurants.length > 0) {
              updates.restaurants = restaurants;
            }
          }
          if (offersRes.ok) {
            const offers = await offersRes.json();
            if (Array.isArray(offers)) updates.offers = offers;
          }
          if (meRes.ok) {
            const data = await meRes.json();
            if (data.user) {
              updates.user = data.user;
              updates.favorites = data.user.favorites || [];
              const ordersRes = await fetch('/api/orders');
              if (ordersRes.ok) {
                updates.orders = await ordersRes.json();
              }
            } else {
              updates.user = null;
            }
          }
          set(updates);
        } catch {
          set({ isBootstrapped: true });
        }
      },

      refreshRestaurants: async () => {
        try {
          const res = await fetch('/api/restaurants');
          if (res.ok) {
            const restaurants = await res.json();
            set({ restaurants });
          }
        } catch {
          // Keep current state
        }
      },

      refreshOrders: async () => {
        try {
          const res = await fetch('/api/orders');
          if (res.ok) {
            const orders = await res.json();
            set({ orders });
          }
        } catch {
          // Keep current state
        }
      },

      login: (user) => {
        set({ user, favorites: user.favorites || [] });
        get().refreshOrders();
      },

      setUser: (user) => set({ user, favorites: user?.favorites || get().favorites }),

      logout: async () => {
        try {
          await fetch('/api/logout', { method: 'POST' });
        } catch {
          // Ignore network error on logout
        }
        set({ user: null, orders: [] });
        get().notify('Signed out successfully', 'info');
      },

      toggleFavorite: async (restaurantId) => {
        const { favorites, user } = get();
        const exists = favorites.includes(restaurantId);
        const nextFavorites = exists
          ? favorites.filter((id) => id !== restaurantId)
          : [...favorites, restaurantId];

        set({ favorites: nextFavorites });
        get().notify(exists ? 'Removed from favorites' : 'Saved to favorites', 'info');

        if (user) {
          try {
            const res = await fetch('/api/profile', {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ toggleFavoriteId: restaurantId }),
            });
            if (res.ok) {
              const updatedUser = await res.json();
              set({ user: updatedUser, favorites: updatedUser.favorites || nextFavorites });
            }
          } catch {
            // Keep optimistic update
          }
        }
      },

      addToCart: (item, restaurant, options) => {
        const cartKey = buildCartKey(item.id, restaurant.id, options);
        const qtyToAdd = options?.quantity ?? 1;
        set((state) => {
          const existing = state.cart.find((i) => i.cartKey === cartKey);
          if (existing) {
            return {
              cart: state.cart.map((i) =>
                i.cartKey === cartKey ? { ...i, quantity: i.quantity + qtyToAdd } : i
              ),
            };
          }
          return {
            cart: [
              ...state.cart,
              {
                ...item,
                cartKey,
                quantity: qtyToAdd,
                restaurantId: restaurant.id,
                restaurantName: restaurant.name,
                restaurantDeliveryFee: restaurant.deliveryFee,
                selectedAddons: options?.selectedAddons || [],
                spiceLevel: options?.spiceLevel,
                notes: options?.notes,
              },
            ],
          };
        });
        get().notify(`Added ${item.name} to bag`, 'success');
      },

      removeFromCart: (cartKey) =>
        set((state) => ({
          cart: state.cart.filter((i) => i.cartKey !== cartKey),
        })),

      updateQuantity: (cartKey, quantity) =>
        set((state) => ({
          cart: state.cart
            .map((i) => (i.cartKey === cartKey ? { ...i, quantity: Math.max(0, quantity) } : i))
            .filter((i) => i.quantity > 0),
        })),

      clearCart: () => set({ cart: [], appliedPromo: null }),

      reorderFromOrder: (order) => {
        if (!order.items || order.items.length === 0) {
          get().notify('No items found to reorder in this order', 'error');
          return;
        }
        set((state) => {
          const nextCart = [...state.cart];
          for (const item of order.items) {
            const key = item.cartKey || buildCartKey(item.id, item.restaurantId, item);
            const idx = nextCart.findIndex((c) => c.cartKey === key);
            if (idx >= 0) {
              nextCart[idx] = { ...nextCart[idx], quantity: nextCart[idx].quantity + item.quantity };
            } else {
              nextCart.push({ ...item, cartKey: key });
            }
          }
          return { cart: nextCart };
        });
        get().notify(`Added items from ${order.id} to your bag`, 'success');
      },

      applyPromo: (code) => {
        set({ appliedPromo: code ? code.trim().toUpperCase() : null });
      },

      placeOrder: (order, updatedUser) =>
        set((state) => ({
          orders: [order, ...state.orders],
          cart: [],
          appliedPromo: null,
          user: updatedUser || state.user,
        })),

      updateOrderStatus: async (orderId, status) => {
        try {
          const res = await fetch(`/api/orders/${orderId}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status }),
          });
          if (!res.ok) {
            const err = await res.json();
            get().notify(err.error || 'Could not update order', 'error');
            return;
          }
          const updated: Order = await res.json();
          set((state) => ({
            orders: state.orders.map((o) => (o.id === orderId ? updated : o)),
          }));
          get().notify(`Order ${orderId} updated to ${status}`, 'info');
        } catch {
          get().notify('Network error updating order', 'error');
        }
      },

      markOrderRated: (orderId) =>
        set((state) => ({
          orders: state.orders.map((o) => (o.id === orderId ? { ...o, rated: true } : o)),
        })),

      notify: (message, type = 'success') => {
        const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        set((state) => ({ toasts: [...state.toasts, { id, message, type }] }));
        setTimeout(() => {
          get().dismissToast(id);
        }, 3200);
      },

      dismissToast: (id) =>
        set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),

      setConciergeOpen: (open) => set({ isConciergeOpen: open }),
      openDishModal: (item, restaurant) => set({ activeDishModal: { item, restaurant } }),
      closeDishModal: () => set({ activeDishModal: null }),
    }),
    {
      name: 'craveflow-storage',
      partialize: (state) => ({
        user: state.user,
        cart: state.cart,
        favorites: state.favorites,
        appliedPromo: state.appliedPromo,
      }),
    }
  )
);
