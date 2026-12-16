import React from 'react';
import { Star, Heart, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Restaurant } from '../types';
import { useStore } from '../store/useStore';
import { FALLBACK_FOOD_IMG, formatPrice } from '../lib/utils';

interface RestaurantCardProps {
  restaurant: Restaurant;
}

export const RestaurantCard: React.FC<RestaurantCardProps> = ({ restaurant }) => {
  const { favorites, toggleFavorite } = useStore();
  const isFav = favorites.includes(restaurant.id);

  const handleFavorite = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavorite(restaurant.id);
  };

  return (
    <Link to={`/restaurant/${restaurant.id}`} className="group cursor-pointer block">
      <div className="relative h-64 rounded-2xl overflow-hidden mb-4 shadow-xl">
        <img
          src={restaurant.image}
          alt={restaurant.name}
          onError={(e) => {
            e.currentTarget.src = FALLBACK_FOOD_IMG;
          }}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent group-hover:from-black/60 transition-colors" />
        {restaurant.promoBadge && (
          <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-primary text-white text-[10px] font-bold uppercase tracking-wider shadow-lg">
            {restaurant.promoBadge}
          </div>
        )}
        <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
          <div className="glass-panel bg-black/40 backdrop-blur-md px-3 py-1 rounded-xl text-white flex items-center gap-1.5">
            <Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />
            <span className="font-bold text-sm">{restaurant.rating}</span>
            <span className="text-white/60 text-xs">({restaurant.reviews})</span>
          </div>
          <div className="glass-panel bg-black/40 backdrop-blur-md px-3 py-1 rounded-xl text-white text-xs font-medium flex items-center gap-1">
            <Clock size={12} className="text-primary" />
            {restaurant.deliveryTime}
          </div>
        </div>
      </div>

      <div className="flex justify-between items-start gap-2">
        <div>
          <h3 className="font-display text-xl text-white group-hover:text-primary transition-colors">
            {restaurant.name}
          </h3>
          <div className="flex items-center flex-wrap gap-2 text-white/65 text-sm mt-1">
            <span>{restaurant.categories[0]}</span>
            <span>•</span>
            <span className="text-primary font-medium">{restaurant.priceRange}</span>
            <span>•</span>
            <span>{restaurant.deliveryFee === 0 ? 'Free Delivery' : `${formatPrice(restaurant.deliveryFee)} Delivery`}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={handleFavorite}
          aria-label={isFav ? `Remove ${restaurant.name} from favorites` : `Save ${restaurant.name} to favorites`}
          className="p-2 rounded-full hover:bg-primary/15 transition-colors text-primary shrink-0"
        >
          <Heart className={`w-5 h-5 transition-transform ${isFav ? 'fill-primary scale-110' : ''}`} />
        </button>
      </div>

      <div className="flex flex-wrap gap-2 mt-3">
        {restaurant.tags.map((tag) => (
          <span
            key={tag}
            className="px-3 py-1 bg-white/5 border border-white/10 rounded-full text-[10px] uppercase font-bold text-white/70 tracking-wider"
          >
            {tag}
          </span>
        ))}
      </div>
    </Link>
  );
};
