import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, Truck, ShoppingBag, ArrowRight, Award, Tag } from 'lucide-react';
import { useStore } from '../store/useStore';
import { calculateOrderBreakdown, formatPrice, getItemUnitPrice } from '../lib/utils';
import { motion } from 'motion/react';

export const Checkout = () => {
  const { cart, placeOrder, user, offers, appliedPromo, applyPromo, notify } = useStore();
  const navigate = useNavigate();

  const defaultAddr = user?.addresses?.find((a) => a.isDefault) || user?.addresses?.[0];
  const [street, setStreet] = React.useState(defaultAddr?.street || '124 Skyline Drive, Metro City');
  const [unit, setUnit] = React.useState(defaultAddr?.unit || 'Penthouse 4B');
  const [floor, setFloor] = React.useState(defaultAddr?.floor || '4th');
  const [instructions, setInstructions] = React.useState(defaultAddr?.instructions || '');

  const [paymentMethod, setPaymentMethod] = React.useState<'card' | 'apple_pay' | 'cash'>('card');
  const [cardLast4, setCardLast4] = React.useState(user?.savedCard?.last4 || '4410');
  const [editingCard, setEditingCard] = React.useState(false);
  const [redeemPoints, setRedeemPoints] = React.useState(false);
  const [promoCodeInput, setPromoCodeInput] = React.useState(appliedPromo || '');
  const [isOrdering, setIsOrdering] = React.useState(false);

  const breakdown = calculateOrderBreakdown({
    cart,
    offers,
    appliedPromo,
    user,
    redeemPoints,
  });

  React.useEffect(() => {
    if (cart.length === 0 && !isOrdering) {
      navigate('/explore');
    }
  }, [cart.length, isOrdering, navigate]);

  if (cart.length === 0) return null;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!street.trim()) {
      notify('Please enter a delivery street address', 'error');
      return;
    }

    setIsOrdering(true);
    try {
      const formattedAddress = [
        street.trim(),
        unit.trim() ? `Unit ${unit.trim()}` : '',
        floor.trim() ? `Floor ${floor.trim()}` : '',
        instructions.trim() ? `(${instructions.trim()})` : '',
      ]
        .filter(Boolean)
        .join(', ');

      const paymentSummary =
        paymentMethod === 'cash'
          ? 'Cash on Delivery'
          : paymentMethod === 'apple_pay'
          ? 'Apple Pay Express'
          : `${user?.savedCard?.brand || 'VISA'} •••• ${cardLast4 || '4410'}`;

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart,
          address: formattedAddress,
          promoCode: appliedPromo,
          redeemPoints,
          paymentSummary,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not place order');
      }

      placeOrder(data.order, data.user);
      navigate('/order-success', { state: { order: data.order } });
    } catch (err: any) {
      notify(err.message || 'Order failed', 'error');
      setIsOrdering(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 md:px-8 py-12">
      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-2 gap-14">
        <div className="space-y-8">
          <h1 className="font-display text-5xl text-white">Checkout</h1>

          {/* Delivery Details */}
          <div className="glass-panel p-8 rounded-[32px] border border-white/10 space-y-5">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-primary/20 text-primary rounded-2xl">
                <Truck size={24} />
              </div>
              <div>
                <h3 className="font-display text-2xl text-white">Delivery Details</h3>
                <p className="text-white/60 text-sm">Edit or select one of your saved addresses</p>
              </div>
            </div>

            {user?.addresses && user.addresses.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {user.addresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => {
                      setStreet(addr.street);
                      setUnit(addr.unit || '');
                      setFloor(addr.floor || '');
                      setInstructions(addr.instructions || '');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 hover:border-primary/50 text-xs font-bold text-white/85"
                  >
                    Use {addr.label}
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-white/60 uppercase tracking-widest mb-2 block">
                  Street Address
                </label>
                <input
                  type="text"
                  required
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  className="w-full p-4 bg-white/5 rounded-xl border border-white/10 text-white outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="text-xs font-bold text-white/60 uppercase tracking-widest mb-2 block">
                    Apartment / Suite
                  </label>
                  <input
                    type="text"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full p-4 bg-white/5 rounded-xl border border-white/10 text-white outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="flex-1">
                  <label className="text-xs font-bold text-white/60 uppercase tracking-widest mb-2 block">
                    Floor
                  </label>
                  <input
                    type="text"
                    value={floor}
                    onChange={(e) => setFloor(e.target.value)}
                    className="w-full p-4 bg-white/5 rounded-xl border border-white/10 text-white outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-white/60 uppercase tracking-widest mb-2 block">
                  Courier Instructions (Optional)
                </label>
                <input
                  type="text"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Gate code, ring doorbell, leave at door..."
                  className="w-full p-4 bg-white/5 rounded-xl border border-white/10 text-white placeholder:text-white/35 outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="glass-panel p-8 rounded-[32px] border border-white/10 space-y-5">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-primary/20 text-primary rounded-2xl">
                <CreditCard size={24} />
              </div>
              <div>
                <h3 className="font-display text-2xl text-white">Payment Method</h3>
                <p className="text-white/60 text-sm">Safe and encrypted checkout.</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'card', label: 'Card' },
                { id: 'apple_pay', label: 'Express Pay' },
                { id: 'cash', label: 'Cash' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPaymentMethod(opt.id as any)}
                  className={`py-3 rounded-xl text-sm font-bold border transition-all ${
                    paymentMethod === opt.id
                      ? 'bg-primary/20 border-primary text-white'
                      : 'bg-white/5 border-white/10 text-white/65'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {paymentMethod === 'card' && (
              <div className="bg-white/5 p-5 rounded-2xl border border-primary/35 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-8 bg-blue-600/20 flex items-center justify-center font-bold text-blue-400 rounded">
                      {user?.savedCard?.brand || 'VISA'}
                    </div>
                    <div>
                      <p className="font-bold text-white">{user?.savedCard?.label || 'Main Debit Card'}</p>
                      <button
                        type="button"
                        onClick={() => setEditingCard((v) => !v)}
                        className="text-primary-fixed text-xs underline"
                      >
                        {editingCard ? 'Done' : 'Edit last 4 digits'}
                      </button>
                    </div>
                  </div>
                  <div className="text-white/80 text-sm font-mono">•••• {cardLast4}</div>
                </div>
                {editingCard && (
                  <input
                    type="text"
                    maxLength={4}
                    value={cardLast4}
                    onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="Last 4 digits"
                    className="w-full p-3 bg-black/30 border border-white/15 rounded-xl text-sm text-white font-mono outline-none"
                  />
                )}
              </div>
            )}
          </div>
        </div>

        {/* Order Details Column */}
        <div className="lg:sticky lg:top-[104px] h-fit">
          <div className="glass-panel p-8 md:p-10 rounded-[40px] shadow-2xl relative overflow-hidden border border-primary/15">
            <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
              <ShoppingBag size={140} />
            </div>

            <h3 className="font-display text-3xl mb-6 relative text-white">Review Bag</h3>

            <div className="space-y-4 mb-6 relative max-h-[260px] overflow-y-auto pr-2 hide-scrollbar">
              {cart.map((item) => (
                <div key={item.cartKey} className="flex justify-between items-center bg-white/5 p-4 rounded-2xl">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-bold text-primary shrink-0">x{item.quantity}</span>
                    <div className="min-w-0">
                      <p className="font-bold text-white truncate">{item.name}</p>
                      <p className="text-white/55 text-xs truncate">{item.restaurantName}</p>
                    </div>
                  </div>
                  <span className="font-bold text-white shrink-0">
                    {formatPrice(getItemUnitPrice(item) * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Promo & Points */}
            <div className="space-y-3 mb-6">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                  <input
                    type="text"
                    value={promoCodeInput}
                    onChange={(e) => setPromoCodeInput(e.target.value)}
                    placeholder="Promo code (e.g. CRAVE50)"
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pl-9 pr-3 text-sm text-white uppercase placeholder:normal-case placeholder:text-white/35 outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const clean = promoCodeInput.trim().toUpperCase();
                    if (!clean) {
                      applyPromo(null);
                      return;
                    }
                    if (!offers.some((o) => o.code === clean)) {
                      notify('Invalid promo code', 'error');
                      return;
                    }
                    applyPromo(clean);
                    notify(`Promo ${clean} applied`, 'success');
                  }}
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-primary text-xs font-bold uppercase text-white"
                >
                  Apply
                </button>
              </div>
              {breakdown.promoMessage && <p className="text-xs text-primary-fixed">{breakdown.promoMessage}</p>}

              {(user?.points || 0) >= 100 && (
                <label className="flex items-center justify-between p-3.5 rounded-2xl bg-white/5 border border-white/10 cursor-pointer">
                  <span className="flex items-center gap-2 text-xs text-white/85">
                    <Award size={16} className="text-primary" />
                    Redeem loyalty points ({user?.points} pts available)
                  </span>
                  <input
                    type="checkbox"
                    checked={redeemPoints}
                    onChange={(e) => setRedeemPoints(e.target.checked)}
                    className="accent-primary w-4 h-4"
                  />
                </label>
              )}
            </div>

            <div className="space-y-3 pt-6 border-t border-white/10 relative text-sm">
              <div className="flex justify-between text-white/70">
                <span>Items Subtotal</span>
                <span className="text-white font-bold">{formatPrice(breakdown.subtotal)}</span>
              </div>
              <div className="flex justify-between text-white/70">
                <span>Priority Delivery</span>
                <span className="text-primary font-bold">
                  {breakdown.deliveryFee === 0 ? 'Free' : formatPrice(breakdown.deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between text-white/70">
                <span>Tax &amp; Service (8.5%)</span>
                <span className="text-white font-bold">{formatPrice(breakdown.tax)}</span>
              </div>
              {breakdown.discount > 0 && (
                <div className="flex justify-between text-green-400">
                  <span>Discounts {breakdown.pointsUsed > 0 ? `(${breakdown.pointsUsed} pts)` : ''}</span>
                  <span className="font-bold">-{formatPrice(breakdown.discount)}</span>
                </div>
              )}

              <div className="pt-4 border-t border-white/10 flex justify-between items-center">
                <span className="text-xl font-display text-white">Total</span>
                <span className="text-3xl font-display font-bold text-primary">{formatPrice(breakdown.total)}</span>
              </div>

              <button
                type="submit"
                disabled={isOrdering}
                className="w-full mt-6 py-5 coral-gradient rounded-full text-white font-display font-bold text-xl shadow-xl shadow-primary/30 flex items-center justify-center gap-3 active:scale-95 transition-all disabled:opacity-50"
              >
                {isOrdering ? (
                  <>
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                      className="w-5 h-5 border-2 border-white border-t-transparent rounded-full"
                    />
                    Finalizing...
                  </>
                ) : (
                  <>
                    Place Secure Order
                    <ArrowRight />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
