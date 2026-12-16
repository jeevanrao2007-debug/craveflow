import React from 'react';
import { Minus, Plus, Trash2, ArrowLeft, ArrowRight, Clock, MapPin, ShoppingBag, Tag, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { calculateOrderBreakdown, FALLBACK_FOOD_IMG, formatPrice, getItemUnitPrice } from '../lib/utils';

export const Cart = () => {
  const { cart, removeFromCart, updateQuantity, clearCart, offers, appliedPromo, applyPromo, user, notify } =
    useStore();
  const navigate = useNavigate();
  const [promoInput, setPromoInput] = React.useState(appliedPromo || '');

  const breakdown = calculateOrderBreakdown({
    cart,
    offers,
    appliedPromo,
    user,
  });

  const defaultAddr = user?.addresses?.find((a) => a.isDefault) || user?.addresses?.[0];

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    const match = offers.find((o) => o.code === code);
    if (!match) {
      notify(`Promo code "${code}" is invalid. Try CRAVE50, FREEDEL, or CHEF10.`, 'error');
      return;
    }
    applyPromo(code);
    notify(`Applied promo code ${code}!`, 'success');
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-24 text-center">
        <h2 className="font-display text-4xl mb-6 text-white">Your bag is empty</h2>
        <p className="text-white/65 mb-8 max-w-md mx-auto">
          Looks like you haven&apos;t added anything yet. Discover some amazing restaurants nearby!
        </p>
        <Link to="/explore" className="inline-block px-8 py-4 coral-gradient rounded-full font-bold text-white shadow-xl">
          Start Exploring
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 md:px-8 py-12">
      <div className="flex flex-col lg:flex-row gap-12">
        {/* Cart Items */}
        <div className="flex-1 space-y-8">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Link
                to="/explore"
                aria-label="Back to explore"
                className="p-3 glass-panel rounded-full text-white/60 hover:text-white"
              >
                <ArrowLeft size={20} />
              </Link>
              <div>
                <h1 className="font-display text-4xl text-white">My Bag</h1>
                {breakdown.uniqueRestaurants.length > 1 && (
                  <p className="text-xs text-amber-300 mt-1">
                    Ordering from {breakdown.uniqueRestaurants.length} kitchens — delivery fees are combined.
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={clearCart}
              className="text-xs font-bold uppercase tracking-widest text-white/50 hover:text-primary transition-colors"
            >
              Clear Bag
            </button>
          </div>

          <div className="space-y-4">
            {cart.map((item) => {
              const unitPrice = getItemUnitPrice(item);
              return (
                <div
                  key={item.cartKey}
                  className="glass-panel p-6 rounded-3xl flex flex-col sm:flex-row gap-6 group hover:bg-white/5 transition-all"
                >
                  <div className="w-24 h-24 rounded-2xl overflow-hidden shrink-0">
                    <img
                      src={item.image}
                      alt={item.name}
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_FOOD_IMG;
                      }}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 flex flex-col justify-center">
                    <div className="flex justify-between items-start gap-3 mb-2">
                      <div>
                        <h4 className="font-display text-xl text-white">{item.name}</h4>
                        <p className="text-white/60 text-sm">{item.restaurantName}</p>
                        {item.selectedAddons && item.selectedAddons.length > 0 && (
                          <p className="text-xs text-primary-fixed mt-1">
                            + {item.selectedAddons.map((a) => a.name).join(', ')}
                          </p>
                        )}
                        {item.spiceLevel && (
                          <p className="text-xs text-white/55">Spice: {item.spiceLevel}</p>
                        )}
                        {item.notes && (
                          <p className="text-xs text-white/55 italic mt-0.5">&ldquo;{item.notes}&rdquo;</p>
                        )}
                      </div>
                      <p className="text-primary font-bold text-lg shrink-0">
                        {formatPrice(unitPrice * item.quantity)}
                      </p>
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center gap-4 bg-white/5 rounded-full p-1 border border-white/10">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.cartKey, item.quantity - 1)}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="p-2 rounded-full hover:bg-white/10 text-white/70 hover:text-white"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="font-bold w-4 text-center text-white">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.cartKey, item.quantity + 1)}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="p-2 rounded-full hover:bg-white/10 text-white/70 hover:text-white"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.cartKey)}
                        aria-label={`Remove ${item.name} from bag`}
                        className="p-2 text-white/40 hover:text-primary transition-colors"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Order Summary */}
        <div className="lg:w-[420px] space-y-6">
          <div className="glass-panel p-8 rounded-[36px] shadow-2xl relative overflow-hidden border border-white/10">
            <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
              <ShoppingBag size={120} />
            </div>

            <h3 className="font-display text-2xl mb-6 relative text-white">Order Summary</h3>

            {/* Promo Code Form */}
            <form onSubmit={handleApplyPromo} className="mb-6 relative">
              <label htmlFor="cart-promo" className="text-[11px] font-bold uppercase tracking-widest text-white/55 mb-2 block">
                Promo Code
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                  <input
                    id="cart-promo"
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="CRAVE50 / FREEDEL"
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pl-9 pr-3 text-sm text-white uppercase placeholder:normal-case placeholder:text-white/35 outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-primary text-white text-xs font-bold uppercase tracking-wider transition-colors"
                >
                  Apply
                </button>
                {appliedPromo && (
                  <button
                    type="button"
                    onClick={() => {
                      applyPromo(null);
                      setPromoInput('');
                    }}
                    aria-label="Remove promo code"
                    className="p-2.5 rounded-xl bg-white/5 hover:bg-red-500/20 text-white/60 hover:text-red-300"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
              {breakdown.promoMessage && (
                <p className="text-xs text-primary-fixed mt-2">{breakdown.promoMessage}</p>
              )}
            </form>

            <div className="space-y-4 relative text-sm">
              <div className="flex justify-between text-white/70">
                <span>Items Subtotal</span>
                <span className="font-bold text-white">{formatPrice(breakdown.subtotal)}</span>
              </div>
              <div className="flex justify-between text-white/70">
                <span>Delivery Fee {user?.isGold ? '(Gold Free)' : ''}</span>
                <span className="font-bold text-white">
                  {breakdown.deliveryFee === 0 ? 'Free' : formatPrice(breakdown.deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between text-white/70">
                <span>Tax &amp; Service (8.5%)</span>
                <span className="font-bold text-white">{formatPrice(breakdown.tax)}</span>
              </div>
              {breakdown.discount > 0 && (
                <div className="flex justify-between text-green-400">
                  <span>Promo Savings</span>
                  <span className="font-bold">-{formatPrice(breakdown.discount)}</span>
                </div>
              )}

              <div className="pt-5 border-t border-white/10 flex justify-between items-center">
                <span className="text-lg text-white">Total</span>
                <span className="text-3xl font-display font-bold text-primary">{formatPrice(breakdown.total)}</span>
              </div>

              <div className="space-y-3 pt-4">
                <div className="flex items-center gap-3 text-xs text-white/70 bg-white/5 p-3.5 rounded-2xl">
                  <Clock size={16} className="text-primary shrink-0" />
                  <span>Estimated delivery: 20-35 min</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-white/70 bg-white/5 p-3.5 rounded-2xl">
                  <MapPin size={16} className="text-primary shrink-0" />
                  <span className="truncate">
                    {defaultAddr ? `${defaultAddr.label}: ${defaultAddr.street}` : 'Confirm address at checkout'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate('/checkout')}
                className="w-full mt-2 py-4 coral-gradient rounded-full text-white font-display font-bold text-lg shadow-xl shadow-primary/30 active:scale-95 transition-all flex items-center justify-center gap-2 group"
              >
                Review Order
                <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
