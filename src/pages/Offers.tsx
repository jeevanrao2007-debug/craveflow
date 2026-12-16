import React from 'react';
import { Tag, Check, Award, ArrowRight, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { RestaurantCard } from '../components/RestaurantCard';

export const Offers = () => {
  const { offers, appliedPromo, applyPromo, notify, restaurants, user } = useStore();
  const navigate = useNavigate();

  const handleApply = (code: string) => {
    applyPromo(code);
    notify(`Promo code ${code} ready! Applied to your checkout.`, 'success');
  };

  const freeDeliverySpots = restaurants.filter((r) => r.deliveryFee === 0 || r.promoBadge);

  return (
    <div className="max-w-7xl mx-auto px-6 md:px-8 py-12 pb-24 space-y-14">
      <section className="glass-panel p-8 md:p-12 rounded-[36px] border border-primary/25 relative overflow-hidden">
        <div className="max-w-2xl space-y-4 relative z-10">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/20 text-primary-fixed text-xs font-bold uppercase tracking-widest">
            <Sparkles size={14} /> Exclusive Perks & Deals
          </span>
          <h1 className="font-display text-4xl md:text-6xl font-bold text-white">
            Curated Offers & Gold Rewards
          </h1>
          <p className="text-white/75 text-base md:text-lg">
            Apply a promo code below with one click, earn 2 points for every dollar spent, and unlock permanent free delivery at 2,000 points.
          </p>
          {user && (
            <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-white/5 border border-white/10 text-sm">
              <Award className="text-primary" size={18} />
              <span>
                Your Balance: <strong className="text-white">{user.points ?? 0} pts</strong>{' '}
                {user.isGold ? '• CraveFlow Gold Active (Free Delivery)' : `• ${Math.max(0, 2000 - (user.points ?? 0))} pts to Gold`}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Promo Codes Grid */}
      <section>
        <h2 className="font-display text-3xl text-white mb-6">Active Promo Codes</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {offers.map((offer) => {
            const isApplied = appliedPromo === offer.code;
            return (
              <div
                key={offer.code}
                className={`glass-panel p-7 rounded-3xl border flex flex-col justify-between gap-6 transition-all ${
                  isApplied ? 'border-primary bg-primary/10' : 'border-white/10 hover:border-white/25'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-3 py-1 rounded-full bg-primary/20 text-primary-fixed text-[10px] font-bold uppercase tracking-widest">
                      {offer.badge}
                    </span>
                    <span className="font-mono text-sm font-bold text-primary flex items-center gap-1.5">
                      <Tag size={14} /> {offer.code}
                    </span>
                  </div>
                  <h3 className="font-display text-2xl text-white">{offer.title}</h3>
                  <p className="text-sm text-white/70 leading-relaxed">{offer.description}</p>
                  <p className="text-xs text-white/50">Minimum order: ${offer.minOrder.toFixed(2)}</p>
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => handleApply(offer.code)}
                    className={`flex-1 py-3.5 rounded-full font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                      isApplied
                        ? 'bg-green-600 text-white'
                        : 'coral-gradient text-white shadow-lg shadow-primary/20 hover:brightness-110'
                    }`}
                  >
                    {isApplied ? (
                      <>
                        <Check size={16} /> Applied to Bag
                      </>
                    ) : (
                      'Apply Code'
                    )}
                  </button>
                  {isApplied && (
                    <button
                      type="button"
                      onClick={() => navigate('/cart')}
                      className="px-4 py-3.5 rounded-full bg-white/10 text-white text-sm font-bold hover:bg-white/20"
                    >
                      Bag
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Featured Free Delivery & Promo Kitchens */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display text-3xl text-white">Featured Deal Kitchens</h2>
          <Link to="/explore" className="text-primary font-bold text-sm inline-flex items-center gap-1 hover:underline">
            Browse All <ArrowRight size={15} />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {freeDeliverySpots.map((r) => (
            <RestaurantCard key={r.id} restaurant={r} />
          ))}
        </div>
      </section>
    </div>
  );
};
