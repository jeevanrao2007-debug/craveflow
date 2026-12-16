import React from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Star,
  Info,
  Clock as Schedule,
  CreditCard,
  ChevronRight,
  Heart,
  Search,
  MessageSquare,
} from 'lucide-react';
import { MenuItemCard } from '../components/MenuItemCard';
import { useStore } from '../store/useStore';
import { Review } from '../types';
import { FALLBACK_FOOD_IMG, formatPrice, getItemUnitPrice } from '../lib/utils';

export const RestaurantDetail = () => {
  const { id } = useParams();
  const { cart, restaurants, favorites, toggleFavorite } = useStore();
  const restaurant = restaurants.find((r) => r.id === id);

  const [activeTab, setActiveTab] = React.useState('All');
  const [menuQuery, setMenuQuery] = React.useState('');
  const [dietaryFilter, setDietaryFilter] = React.useState('All');
  const [showAllergenPanel, setShowAllergenPanel] = React.useState(false);
  const [reviews, setReviews] = React.useState<Review[]>([]);

  React.useEffect(() => {
    setActiveTab('All');
    setMenuQuery('');
    setDietaryFilter('All');
    if (!id) return;
    fetch(`/api/restaurants/${id}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.reviews) setReviews(data.reviews);
      })
      .catch(() => {});
  }, [id]);

  if (!restaurant) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-24 text-center space-y-6">
        <h1 className="font-display text-4xl text-white">Restaurant Not Found</h1>
        <p className="text-white/65">This kitchen may have updated its listing or moved off CraveFlow.</p>
        <Link to="/explore" className="inline-block px-8 py-4 coral-gradient rounded-full font-bold text-white">
          Back to Explore
        </Link>
      </div>
    );
  }

  const isFav = favorites.includes(restaurant.id);
  const menuCategories = ['All', ...Array.from(new Set(restaurant.menu.map((m) => m.category)))];

  const filteredMenu = restaurant.menu.filter((item) => {
    if (activeTab !== 'All' && item.category !== activeTab) return false;
    if (dietaryFilter !== 'All' && !item.dietary?.includes(dietaryFilter as any)) return false;
    if (menuQuery.trim()) {
      const q = menuQuery.toLowerCase();
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        (item.dietary || []).some((d) => d.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const allAllergens = Array.from(
    new Set(restaurant.menu.flatMap((m) => m.allergens || []))
  );

  const totalInCart = cart
    .filter((item) => item.restaurantId === restaurant.id)
    .reduce((acc, item) => acc + getItemUnitPrice(item) * item.quantity, 0);

  const countInCart = cart
    .filter((item) => item.restaurantId === restaurant.id)
    .reduce((acc, item) => acc + item.quantity, 0);

  return (
    <div className="pb-40">
      {/* Hero Banner */}
      <section className="relative h-72 md:h-96 w-full overflow-hidden">
        <img
          src={restaurant.bannerImage}
          alt={restaurant.name}
          onError={(e) => {
            e.currentTarget.src = FALLBACK_FOOD_IMG;
          }}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0f0705] via-black/40 to-black/20" />
        <div className="absolute top-4 left-6 right-6 md:left-8 md:right-8 flex justify-between items-center">
          <Link
            to="/explore"
            aria-label="Back to explore"
            className="p-3 glass-panel rounded-full text-white flex items-center justify-center hover:bg-white/20 transition-all"
          >
            <ArrowLeft size={20} />
          </Link>
          <button
            type="button"
            onClick={() => toggleFavorite(restaurant.id)}
            aria-label={isFav ? 'Remove from favorites' : 'Save to favorites'}
            className="p-3 glass-panel rounded-full text-white hover:bg-white/20 transition-all"
          >
            <Heart size={20} className={isFav ? 'fill-primary text-primary' : ''} />
          </button>
        </div>
        <div className="absolute bottom-0 left-0 p-6 md:p-12 w-full">
          <span className="text-xs font-bold uppercase tracking-widest text-primary-fixed">
            {restaurant.neighborhood} • {restaurant.categories.join(' • ')}
          </span>
          <h1 className="font-display text-4xl md:text-6xl mb-2 text-white font-bold mt-1">
            {restaurant.name}
          </h1>
          <p className="text-white/80 font-medium max-w-2xl text-base md:text-lg">
            {restaurant.description}
          </p>
        </div>
      </section>

      {/* Info Bar */}
      <section className="px-6 md:px-12 -mt-6 relative z-10 max-w-7xl mx-auto">
        <div className="glass-panel p-6 rounded-3xl shadow-2xl flex flex-wrap gap-6 items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-primary/20 text-primary-fixed px-4 py-2 rounded-full border border-primary/30">
              <Star className="w-4 h-4 fill-primary text-primary" />
              <span className="font-bold">{restaurant.rating}</span>
            </div>
            <span className="text-white/60 text-sm">{restaurant.reviews}+ Reviews</span>
          </div>
          <div className="flex items-center gap-2 text-white/90">
            <Schedule className="text-primary" size={20} />
            <span className="font-medium text-base md:text-lg">{restaurant.deliveryTime}</span>
          </div>
          <div className="flex items-center gap-2 text-white/90">
            <CreditCard className="text-primary" size={20} />
            <span className="font-medium text-base md:text-lg">
              {restaurant.priceRange} •{' '}
              {restaurant.deliveryFee === 0 ? 'Free Delivery' : `${formatPrice(restaurant.deliveryFee)} Delivery`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowAllergenPanel((s) => !s)}
            className="flex items-center gap-2 text-white/85 hover:text-primary transition-colors text-sm font-medium"
          >
            <Info className="text-primary" size={18} />
            <span>{showAllergenPanel ? 'Hide Allergen Info' : 'Ingredients & Allergens'}</span>
          </button>
        </div>

        {showAllergenPanel && (
          <div className="mt-4 glass-panel p-6 rounded-3xl border border-amber-500/20 space-y-2">
            <h3 className="font-display text-lg text-white">Kitchen Allergen & Prep Guide</h3>
            <p className="text-sm text-white/75">
              Common allergens present in {restaurant.name}&apos;s kitchen:{' '}
              <strong className="text-amber-300">
                {allAllergens.length > 0 ? allAllergens.join(', ') : 'None listed for current dishes'}
              </strong>
              . Click any dish card below to view dish-specific calories, allergens, and add kitchen instructions.
            </p>
          </div>
        )}
      </section>

      {/* Menu Sections */}
      <section className="mt-10 px-6 md:px-12 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4 mb-8 sticky top-[72px] bg-[#0f0705]/95 backdrop-blur-md z-30 pt-4">
          <div className="flex gap-2 overflow-x-auto hide-scrollbar">
            {menuCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveTab(cat)}
                className={`px-5 py-2 font-display text-base whitespace-nowrap rounded-full transition-all ${
                  activeTab === cat
                    ? 'bg-primary text-white font-bold'
                    : 'text-white/70 hover:text-white hover:bg-white/5'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
              <input
                type="text"
                value={menuQuery}
                onChange={(e) => setMenuQuery(e.target.value)}
                placeholder="Search menu..."
                className="bg-white/5 border border-white/10 rounded-xl pl-9 pr-3 py-2 text-sm text-white placeholder:text-white/40 outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
            <select
              value={dietaryFilter}
              onChange={(e) => setDietaryFilter(e.target.value)}
              aria-label="Filter menu by dietary preference"
              className="bg-[#1a0d0a] border border-white/10 rounded-xl px-3 py-2 text-sm text-white outline-none"
            >
              {['All', 'Vegetarian', 'Vegan', 'Gluten-Free', 'Spicy', 'High-Protein'].map((d) => (
                <option key={d} value={d}>
                  {d === 'All' ? 'All Diets' : d}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredMenu.map((item) => (
            <MenuItemCard key={item.id} item={item} restaurant={restaurant} />
          ))}
          {filteredMenu.length === 0 && (
            <div className="col-span-full py-12 text-center glass-panel rounded-3xl">
              <p className="text-white/70">No dishes match that filter in {restaurant.name}&apos;s menu.</p>
            </div>
          )}
        </div>
      </section>

      {/* Customer Reviews */}
      {reviews.length > 0 && (
        <section className="mt-16 px-6 md:px-12 max-w-7xl mx-auto">
          <h3 className="font-display text-2xl text-white mb-6 flex items-center gap-2">
            <MessageSquare size={20} className="text-primary" /> Verified Diners ({reviews.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {reviews.map((rv) => (
              <div key={rv.id} className="glass-panel p-6 rounded-3xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">{rv.userName}</span>
                  <span className="inline-flex items-center gap-1 text-sm font-bold text-primary">
                    <Star size={14} className="fill-primary" /> {rv.rating}.0
                  </span>
                </div>
                <p className="text-sm text-white/75">{rv.comment}</p>
                <p className="text-xs text-white/45">{rv.date}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Sticky Bottom Cart Summary */}
      {countInCart > 0 && (
        <div className="fixed bottom-0 w-full z-50 px-6 pb-8 pointer-events-none">
          <Link
            to="/cart"
            className="max-w-4xl mx-auto bg-primary text-white rounded-3xl p-5 flex items-center justify-between shadow-[0_20px_50px_rgba(181,28,1,0.4)] pointer-events-auto backdrop-blur-lg border border-white/20 active:scale-[0.98] transition-all hover:brightness-110"
          >
            <div className="flex items-center gap-4">
              <div className="bg-white/20 w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-xl">
                {countInCart}
              </div>
              <div>
                <p className="font-bold text-lg">View Cart</p>
                <p className="text-white/70 text-xs uppercase tracking-widest">{restaurant.name}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-2xl font-bold">{formatPrice(totalInCart)}</span>
              <ChevronRight size={24} />
            </div>
          </Link>
        </div>
      )}
    </div>
  );
};
