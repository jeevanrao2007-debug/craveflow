import React from 'react';
import { Plus, Minus, SlidersHorizontal } from 'lucide-react';
import { MenuItem, Restaurant } from '../types';
import { useStore } from '../store/useStore';
import { FALLBACK_FOOD_IMG, formatPrice } from '../lib/utils';

interface MenuItemCardProps {
  item: MenuItem;
  restaurant?: Restaurant;
}

export const MenuItemCard: React.FC<MenuItemCardProps> = ({ item, restaurant }) => {
  const { addToCart, updateQuantity, cart, openDishModal } = useStore();

  const matchingSimpleItem = restaurant
    ? cart.find(
        (c) =>
          c.id === item.id &&
          c.restaurantId === restaurant.id &&
          (!c.selectedAddons || c.selectedAddons.length === 0) &&
          !c.notes
      )
    : undefined;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (restaurant) {
      addToCart(item, restaurant);
    }
  };

  const handleOpenDetails = () => {
    if (restaurant) {
      openDishModal(item, restaurant);
    }
  };

  return (
    <div
      onClick={handleOpenDetails}
      className="glass-panel bg-white/5 border border-white/5 rounded-2xl p-4 group transition-all duration-300 hover:translate-y-[-6px] hover:border-primary/30 cursor-pointer flex flex-col"
    >
      <div className="relative aspect-[4/3] rounded-xl overflow-hidden mb-4">
        <img
          src={item.image}
          alt={item.name}
          onError={(e) => {
            e.currentTarget.src = FALLBACK_FOOD_IMG;
          }}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
        {item.trending && (
          <div className="absolute top-3 left-3 bg-primary text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest">
            Trending
          </div>
        )}
        {item.bestseller && !item.trending && (
          <div className="absolute top-3 left-3 bg-secondary text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest">
            Best Seller
          </div>
        )}
        {restaurant && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleOpenDetails();
            }}
            aria-label={`Customize ${item.name}`}
            className="absolute top-3 right-3 p-2 rounded-full bg-black/55 backdrop-blur-md text-white/80 hover:text-white hover:bg-primary transition-colors opacity-0 group-hover:opacity-100"
          >
            <SlidersHorizontal size={14} />
          </button>
        )}
      </div>

      <div className="flex justify-between items-start gap-2 mb-1.5">
        <h4 className="font-display text-lg text-white leading-snug">{item.name}</h4>
        <span className="text-primary font-bold shrink-0">{formatPrice(item.price)}</span>
      </div>

      {restaurant && (
        <p className="text-[11px] text-white/50 font-medium mb-1.5">{restaurant.name}</p>
      )}

      <p className="text-white/70 text-sm mb-3 line-clamp-2 flex-1">{item.description}</p>

      {item.dietary && item.dietary.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {item.dietary.slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-semibold text-white/70"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {matchingSimpleItem ? (
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full py-1.5 px-2 rounded-xl bg-primary/20 border border-primary/40 flex items-center justify-between"
        >
          <button
            type="button"
            onClick={() => updateQuantity(matchingSimpleItem.cartKey, matchingSimpleItem.quantity - 1)}
            aria-label={`Decrease quantity of ${item.name}`}
            className="p-2 rounded-lg hover:bg-primary/30 text-white transition-colors"
          >
            <Minus size={15} />
          </button>
          <span className="font-bold text-sm text-white">{matchingSimpleItem.quantity} in bag</span>
          <button
            type="button"
            onClick={() => updateQuantity(matchingSimpleItem.cartKey, matchingSimpleItem.quantity + 1)}
            aria-label={`Increase quantity of ${item.name}`}
            className="p-2 rounded-lg hover:bg-primary/30 text-white transition-colors"
          >
            <Plus size={15} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleQuickAdd}
          disabled={!restaurant}
          className="w-full py-3 rounded-xl bg-white/5 border border-white/10 hover:bg-primary hover:border-primary text-white font-medium transition-all duration-300 flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
        >
          <Plus size={16} />
          Add to Bag
        </button>
      )}
    </div>
  );
};
