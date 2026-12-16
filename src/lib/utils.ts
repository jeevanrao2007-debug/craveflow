import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { AddonOption, CartItem, MenuItem, PromoOffer, User } from '../types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(price: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(price);
}

export function getItemUnitPrice(item: Pick<MenuItem, 'price'> & { selectedAddons?: AddonOption[] }) {
  const addonsTotal = (item.selectedAddons || []).reduce((sum, a) => sum + a.price, 0);
  return item.price + addonsTotal;
}

export function getCartTotals(cart: CartItem[]) {
  const subtotal = cart.reduce((acc, item) => acc + getItemUnitPrice(item) * item.quantity, 0);
  const uniqueRestaurants = Array.from(new Set(cart.map((c) => c.restaurantId)));
  const deliveryFee = uniqueRestaurants.reduce((sum, rId) => {
    const match = cart.find((c) => c.restaurantId === rId);
    return sum + (match?.restaurantDeliveryFee ?? 2.5);
  }, 0);
  return { subtotal, deliveryFee, uniqueRestaurants };
}

export function calculateOrderBreakdown(params: {
  cart: CartItem[];
  offers: PromoOffer[];
  appliedPromo: string | null;
  user: User | null;
  redeemPoints?: boolean;
}) {
  const { cart, offers, appliedPromo, user, redeemPoints } = params;
  const { subtotal, deliveryFee: baseDeliveryFee, uniqueRestaurants } = getCartTotals(cart);

  let deliveryFee = user?.isGold ? 0 : baseDeliveryFee;
  let promoDiscount = 0;
  let promoMessage = '';
  const activeOffer = appliedPromo ? offers.find((o) => o.code === appliedPromo.toUpperCase()) : undefined;

  if (activeOffer) {
    if (subtotal < activeOffer.minOrder) {
      promoMessage = `Add ${formatPrice(activeOffer.minOrder - subtotal)} more to activate ${activeOffer.code}`;
    } else if (activeOffer.discountType === 'percent') {
      const raw = (subtotal * activeOffer.discountValue) / 100;
      promoDiscount = activeOffer.maxDiscount ? Math.min(raw, activeOffer.maxDiscount) : raw;
      promoMessage = `${activeOffer.code} applied (-${formatPrice(promoDiscount)})`;
    } else if (activeOffer.discountType === 'flat') {
      promoDiscount = activeOffer.discountValue;
      promoMessage = `${activeOffer.code} applied (-${formatPrice(promoDiscount)})`;
    } else if (activeOffer.discountType === 'free_delivery') {
      deliveryFee = 0;
      promoMessage = `${activeOffer.code} applied (Free Delivery)`;
    }
  }

  let pointsUsed = 0;
  let pointsDiscount = 0;
  if (redeemPoints && (user?.points || 0) >= 100) {
    const maxPointsValue = subtotal * 0.2;
    const usable = Math.min(user?.points || 0, Math.floor(maxPointsValue * 100));
    pointsUsed = Math.floor(usable / 100) * 100;
    pointsDiscount = pointsUsed / 100;
  }

  const discount = Math.min(subtotal, promoDiscount + pointsDiscount);
  const taxableBase = Math.max(0, subtotal - discount);
  const tax = Number((taxableBase * 0.085).toFixed(2));
  const total = Number((taxableBase + deliveryFee + tax).toFixed(2));

  return {
    subtotal: Number(subtotal.toFixed(2)),
    deliveryFee: Number(deliveryFee.toFixed(2)),
    discount: Number(discount.toFixed(2)),
    tax,
    total,
    pointsUsed,
    promoMessage,
    uniqueRestaurants,
  };
}

export const FALLBACK_FOOD_IMG =
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&q=80&w=800';
