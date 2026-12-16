export interface AddonOption {
  id: string;
  name: string;
  price: number;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category: string;
  tags?: string[];
  dietary?: ('Vegetarian' | 'Vegan' | 'Gluten-Free' | 'Spicy' | 'High-Protein')[];
  allergens?: string[];
  calories?: number;
  addons?: AddonOption[];
  trending?: boolean;
  bestseller?: boolean;
}

export interface Restaurant {
  id: string;
  name: string;
  description: string;
  neighborhood: string;
  rating: number;
  reviews: number;
  priceRange: '$' | '$$' | '$$$';
  deliveryTime: string;
  deliveryFee: number;
  promoBadge?: string;
  image: string;
  bannerImage: string;
  categories: string[];
  tags: string[];
  menu: MenuItem[];
}

export interface CartItem extends MenuItem {
  cartKey: string;
  quantity: number;
  restaurantId: string;
  restaurantName: string;
  restaurantDeliveryFee?: number;
  selectedAddons?: AddonOption[];
  spiceLevel?: 'Mild' | 'Medium' | 'Hot';
  notes?: string;
}

export interface Address {
  id: string;
  label: string;
  street: string;
  unit?: string;
  floor?: string;
  instructions?: string;
  isDefault?: boolean;
}

export interface SavedCard {
  brand: string;
  last4: string;
  label: string;
}

export type OrderStatus =
  | 'Order Placed'
  | 'Preparing'
  | 'Out for Delivery'
  | 'Arrived'
  | 'Completed'
  | 'Cancelled';

export interface Order {
  id: string;
  userId?: string;
  customerName?: string;
  restaurantId?: string;
  restaurantName?: string;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  tax: number;
  discount: number;
  total: number;
  promoCode?: string;
  pointsRedeemed?: number;
  pointsEarned?: number;
  status: OrderStatus;
  date: string;
  createdAt?: string;
  statusUpdatedAt?: string;
  address: string;
  paymentSummary?: string;
  eta?: string;
  rated?: boolean;
  rider?: {
    name: string;
    rating: number;
    image: string;
    vehicle?: string;
  };
}

export interface Review {
  id: string;
  orderId: string;
  restaurantId: string;
  restaurantName: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  date: string;
}

export interface PromoOffer {
  code: string;
  title: string;
  description: string;
  discountType: 'percent' | 'flat' | 'free_delivery';
  discountValue: number;
  minOrder: number;
  maxDiscount?: number;
  badge: string;
}

export interface User {
  id: string;
  name: string;
  phone?: string;
  email: string;
  avatar: string;
  role: 'user' | 'admin';
  isGold?: boolean;
  points?: number;
  favorites?: string[];
  addresses?: Address[];
  savedCard?: SavedCard;
}
