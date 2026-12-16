import React from 'react';
import { X, Plus, Minus, Flame, AlertTriangle, Check } from 'lucide-react';
import { useStore } from '../store/useStore';
import { AddonOption } from '../types';
import { FALLBACK_FOOD_IMG, formatPrice } from '../lib/utils';

export const DishModal = () => {
  const { activeDishModal, closeDishModal, addToCart } = useStore();
  const [selectedAddons, setSelectedAddons] = React.useState<AddonOption[]>([]);
  const [spiceLevel, setSpiceLevel] = React.useState<'Mild' | 'Medium' | 'Hot'>('Medium');
  const [notes, setNotes] = React.useState('');
  const [quantity, setQuantity] = React.useState(1);

  React.useEffect(() => {
    setSelectedAddons([]);
    setSpiceLevel('Medium');
    setNotes('');
    setQuantity(1);
  }, [activeDishModal?.item.id]);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && activeDishModal) closeDishModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeDishModal, closeDishModal]);

  if (!activeDishModal) return null;

  const { item, restaurant } = activeDishModal;
  const addonsSum = selectedAddons.reduce((s, a) => s + a.price, 0);
  const totalPrice = (item.price + addonsSum) * quantity;

  const toggleAddon = (addon: AddonOption) => {
    setSelectedAddons((prev) =>
      prev.some((a) => a.id === addon.id)
        ? prev.filter((a) => a.id !== addon.id)
        : [...prev, addon]
    );
  };

  const handleConfirm = () => {
    addToCart(item, restaurant, {
      selectedAddons,
      spiceLevel: item.dietary?.includes('Spicy') || item.category === 'Asian' ? spiceLevel : undefined,
      notes: notes.trim() || undefined,
      quantity,
    });
    closeDishModal();
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dish-modal-title"
      onClick={closeDishModal}
    >
      <div
        className="w-full max-w-xl bg-[#160b08] border border-white/15 rounded-3xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-56 shrink-0">
          <img
            src={item.image}
            alt={item.name}
            onError={(e) => {
              e.currentTarget.src = FALLBACK_FOOD_IMG;
            }}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#160b08] via-black/30 to-transparent" />
          <button
            type="button"
            onClick={closeDishModal}
            aria-label="Close dish details"
            className="absolute top-4 right-4 p-2.5 rounded-full bg-black/60 text-white hover:bg-primary transition-colors"
          >
            <X size={18} />
          </button>
          <div className="absolute bottom-4 left-6 right-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-primary-fixed mb-1">
                {restaurant.name} • {item.category}
              </p>
              <h2 id="dish-modal-title" className="font-display text-2xl md:text-3xl font-bold text-white">
                {item.name}
              </h2>
            </div>
            <span className="text-xl font-bold text-primary shrink-0">{formatPrice(item.price)}</span>
          </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          <p className="text-white/75 text-sm leading-relaxed">{item.description}</p>

          <div className="flex flex-wrap gap-2">
            {item.calories && (
              <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-white/80 flex items-center gap-1">
                <Flame size={12} className="text-primary" /> {item.calories} kcal
              </span>
            )}
            {(item.dietary || []).map((tag) => (
              <span
                key={tag}
                className="px-3 py-1 rounded-full bg-primary/15 border border-primary/30 text-xs font-semibold text-primary-fixed"
              >
                {tag}
              </span>
            ))}
          </div>

          {item.allergens && item.allergens.length > 0 && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200">
              <AlertTriangle size={15} className="shrink-0 mt-0.5 text-amber-400" />
              <span>Contains allergens: {item.allergens.join(', ')}</span>
            </div>
          )}

          {(item.dietary?.includes('Spicy') || item.category === 'Asian') && (
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-white/60 mb-2">Spice Preference</p>
              <div className="grid grid-cols-3 gap-2">
                {(['Mild', 'Medium', 'Hot'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSpiceLevel(lvl)}
                    className={`py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                      spiceLevel === lvl
                        ? 'bg-primary border-primary text-white'
                        : 'bg-white/5 border-white/10 text-white/75 hover:bg-white/10'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          )}

          {item.addons && item.addons.length > 0 && (
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-white/60 mb-2">Chef Add-ons</p>
              <div className="space-y-2">
                {item.addons.map((addon) => {
                  const active = selectedAddons.some((a) => a.id === addon.id);
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      onClick={() => toggleAddon(addon)}
                      className={`w-full flex items-center justify-between p-3.5 rounded-2xl border transition-all text-left ${
                        active
                          ? 'bg-primary/15 border-primary text-white'
                          : 'bg-white/5 border-white/10 text-white/80 hover:bg-white/10'
                      }`}
                    >
                      <span className="flex items-center gap-3 text-sm font-medium">
                        <span
                          className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                            active ? 'bg-primary border-primary text-white' : 'border-white/30'
                          }`}
                        >
                          {active && <Check size={12} />}
                        </span>
                        {addon.name}
                      </span>
                      <span className="text-sm font-bold text-primary">+{formatPrice(addon.price)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label htmlFor="dish-notes" className="text-xs font-bold uppercase tracking-widest text-white/60 mb-2 block">
              Kitchen Instructions (Optional)
            </label>
            <textarea
              id="dish-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="E.g. dressing on the side, extra napkins, no cilantro..."
              className="w-full bg-white/5 border border-white/10 rounded-2xl p-3 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>

        <div className="p-6 border-t border-white/10 bg-[#120806] flex items-center gap-4">
          <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-full px-2 py-1">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="p-2 rounded-full hover:bg-white/10 text-white/80"
            >
              <Minus size={15} />
            </button>
            <span className="w-5 text-center font-bold">{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              aria-label="Increase quantity"
              className="p-2 rounded-full hover:bg-white/10 text-white/80"
            >
              <Plus size={15} />
            </button>
          </div>
          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 py-4 coral-gradient rounded-full text-white font-display font-bold shadow-lg shadow-primary/30 hover:brightness-110 active:scale-[0.98] transition-all"
          >
            Add to Bag • {formatPrice(totalPrice)}
          </button>
        </div>
      </div>
    </div>
  );
};
