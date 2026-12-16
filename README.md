# CraveFlow

A full-stack gourmet food discovery, ordering, live tracking, and kitchen administration platform built with React, TypeScript, Tailwind CSS, Zustand, and Express.

## Features

- **Curated Discovery & Filtering**: Browse 9 partner kitchens and 18+ dishes across Pizza, Pasta, Burgers, Asian, Mexican, Steaks, Desserts, and Healthy categories with live search, price tier, dietary, rating, and delivery-fee filters.
- **Dish Customization**: Interactive modal for chef add-ons, spice levels, calorie & allergen info, and kitchen instructions.
- **AI Craving Concierge**: Server-side recommendation endpoint (`/api/ai/recommend`) powered by `@google/genai` (`gemini-2.5-flash`) with an automatic local matching fallback when `GEMINI_API_KEY` is not set.
- **Cart, Promos & Loyalty Points**: Multi-kitchen fee breakdown, promo codes (`CRAVE50`, `FREEDEL`, `CHEF10`), tax calculation, points earning/redemption, and CraveFlow Gold free delivery.
- **Live Order Tracking & Reviews**: 5-step order status tracker, assigned courier details, 1-click reorder, order cancellation, saved addresses, and verified diner reviews.
- **Admin Dashboard**: Live revenue/order analytics, order status progression, restaurant/dish management, and user overview.

## Run Locally

### Windows Quick Start
Double-click `run-local.bat` to verify Node.js, install dependencies if needed, initialize `.env.local` from `.env.example`, open `http://localhost:3000`, and start the dev server.

### Manual Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and configure optional environment variables (`GEMINI_API_KEY`, `SESSION_SECRET`, `ADMIN_SEED_PHONE`, `ADMIN_SEED_PASSWORD`):
   ```bash
   cp .env.example .env.local
   ```
3. Start the app:
   ```bash
   npm run dev
   ```
4. Build & typecheck:
   ```bash
   npm run lint
   npm run build
   ```

## Security Notes

- Never commit `.env.local`, `db.json`, or `users.json` (all are excluded via `.gitignore`).
- `GEMINI_API_KEY` is read strictly on the Express backend (`server.ts`) and never bundled into client assets.
- Passwords are hashed with `bcryptjs` and sessions use HMAC-SHA256 signed `httpOnly` cookies.
