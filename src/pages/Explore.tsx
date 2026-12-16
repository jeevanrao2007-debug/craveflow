import React from 'react';
import {
  Search,
  Settings2 as Tune,
  Map as MapIcon,
  ArrowRight,
  Clock as Schedule,
  Star,
  Sparkles,
  X,
  MapPin,
} from 'lucide-react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { RestaurantCard } from '../components/RestaurantCard';
import { MenuItemCard } from '../components/MenuItemCard';
import { useStore } from '../store/useStore';
import { cn, FALLBACK_FOOD_IMG } from '../lib/utils';

export const Explore = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { restaurants, applyPromo, notify, setConciergeOpen } = useStore();

  const initialCat = searchParams.get('category') || 'All Foods';
  const [activeCategory, setActiveCategory] = React.useState(initialCat);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [showFilters, setShowFilters] = React.useState(false);
  const [showZonesModal, setShowZonesModal] = React.useState(false);
  const [showAllTrending, setShowAllTrending] = React.useState(false);

  // Filter state
  const [priceFilter, setPriceFilter] = React.useState<'All' | '$' | '$$' | '$$$'>('All');
  const [freeDeliveryOnly, setFreeDeliveryOnly] = React.useState(false);
  const [minRating, setMinRating] = React.useState<number>(0);
  const [dietaryFilter, setDietaryFilter] = React.useState<string>('All');
  const [sortBy, setSortBy] = React.useState<'rating' | 'deliveryFee' | 'reviews'>('rating');

  React.useEffect(() => {
    const paramCat = searchParams.get('category');
    if (paramCat) setActiveCategory(paramCat);
  }, [searchParams]);

  const categories = ['All Foods', 'Pizza', 'Pasta', 'Burgers', 'Asian', 'Mexican', 'Steaks', 'Desserts', 'Healthy'];
  const popularSuggestions = [
    { label: 'Artisan Pizza', query: 'Pizza' },
    { label: 'Birria Tacos', query: 'Birria' },
    { label: 'Truffle Pasta', query: 'Cacio e Pepe' },
    { label: 'Falafel Mezze', query: 'Falafel' },
  ];

  const handleCategoryChange = (cat: string) => {
    setActiveCategory(cat);
    if (cat === 'All Foods') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', cat);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const allMenuPairs = React.useMemo(() => {
    const map = new Map<string, { item: (typeof restaurants)[number]['menu'][number]; restaurant: (typeof restaurants)[number] }>();
    for (const r of restaurants) {
      for (const m of r.menu) {
        if (!map.has(m.id)) {
          map.set(m.id, { item: m, restaurant: r });
        }
      }
    }
    return Array.from(map.values());
  }, [restaurants]);

  const query = searchQuery.trim().toLowerCase();

  const filteredRestaurants = React.useMemo(() => {
    return restaurants
      .filter((r) => {
        if (activeCategory !== 'All Foods') {
          const matchesCat =
            r.categories.some((c) => c.toLowerCase() === activeCategory.toLowerCase()) ||
            r.menu.some((m) => m.category.toLowerCase() === activeCategory.toLowerCase());
          if (!matchesCat) return false;
        }
        if (priceFilter !== 'All' && r.priceRange !== priceFilter) return false;
        if (freeDeliveryOnly && r.deliveryFee > 0) return false;
        if (r.rating < minRating) return false;
        if (dietaryFilter !== 'All') {
          const hasDietary = r.menu.some((m) => m.dietary?.includes(dietaryFilter as any));
          if (!hasDietary) return false;
        }
        if (query) {
          const inRestaurant =
            r.name.toLowerCase().includes(query) ||
            r.description.toLowerCase().includes(query) ||
            r.neighborhood.toLowerCase().includes(query) ||
            r.categories.some((c) => c.toLowerCase().includes(query)) ||
            r.tags.some((t) => t.toLowerCase().includes(query));
          const inMenu = r.menu.some(
            (m) =>
              m.name.toLowerCase().includes(query) ||
              m.description.toLowerCase().includes(query) ||
              (m.dietary || []).some((d) => d.toLowerCase().includes(query))
          );
          if (!inRestaurant && !inMenu) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'deliveryFee') return a.deliveryFee - b.deliveryFee;
        if (sortBy === 'reviews') return b.reviews - a.reviews;
        return b.rating - a.rating;
      });
  }, [restaurants, activeCategory, priceFilter, freeDeliveryOnly, minRating, dietaryFilter, query, sortBy]);

  const filteredDishes = React.useMemo(() => {
    return allMenuPairs.filter(({ item, restaurant }) => {
      if (activeCategory !== 'All Foods' && item.category.toLowerCase() !== activeCategory.toLowerCase()) {
        return false;
      }
      if (dietaryFilter !== 'All' && !item.dietary?.includes(dietaryFilter as any)) return false;
      if (freeDeliveryOnly && restaurant.deliveryFee > 0) return false;
      if (query) {
        const hay = `${item.name} ${item.description} ${item.category} ${(item.dietary || []).join(' ')} ${restaurant.name}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [allMenuPairs, activeCategory, dietaryFilter, freeDeliveryOnly, query]);

  const activeFilterCount =
    (priceFilter !== 'All' ? 1 : 0) +
    (freeDeliveryOnly ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (dietaryFilter !== 'All' ? 1 : 0);

  const resetFilters = () => {
    setPriceFilter('All');
    setFreeDeliveryOnly(false);
    setMinRating(0);
    setDietaryFilter('All');
    setSortBy('rating');
    setSearchQuery('');
    handleCategoryChange('All Foods');
  };

  const handleClaimBannerPromo = () => {
    applyPromo('CRAVE50');
    notify('Promo code CRAVE50 applied to your bag!', 'success');
    navigate('/offers');
  };

  const trendingList = showAllTrending ? restaurants : restaurants.slice(0, 2);

  return (
    <div className="max-w-7xl mx-auto px-6 md:px-8 pb-24 space-y-12">
      {/* Search & Suggestions */}
      <section className="pt-8">
        <div className="relative group max-w-3xl mx-auto flex gap-3">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-white/50">
              <Search size={20} />
            </div>
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-10 focus:ring-2 focus:ring-primary text-base md:text-lg text-white placeholder:text-white/40 transition-all duration-300 outline-none"
              placeholder="Search dishes, cuisines, dietary tags, or restaurants..."
              type="text"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute inset-y-0 right-3 flex items-center text-white/50 hover:text-white"
              >
                <X size={18} />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setConciergeOpen(true)}
            className="hidden sm:flex items-center gap-2 px-5 rounded-2xl coral-gradient text-white font-bold text-sm shadow-lg shadow-primary/20 hover:brightness-110 transition-all shrink-0"
          >
            <Sparkles size={16} /> Ask AI
          </button>
        </div>

        <div className="flex flex-wrap gap-3 mt-4 py-1 justify-center items-center text-sm">
          <span className="text-white/50 whitespace-nowrap">Popular:</span>
          {popularSuggestions.map((tag) => (
            <button
              key={tag.label}
              type="button"
              onClick={() => setSearchQuery(tag.query)}
              className="text-primary hover:underline whitespace-nowrap font-medium"
            >
              {tag.label}
            </button>
          ))}
        </div>
      </section>

      {/* Category Pills */}
      <nav className="flex gap-3 overflow-x-auto hide-scrollbar py-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => handleCategoryChange(cat)}
            className={cn(
              'px-6 py-3 rounded-full font-bold transition-all shrink-0 flex items-center gap-2 text-sm',
              activeCategory === cat
                ? 'bg-primary text-white shadow-lg shadow-primary/20 scale-105'
                : 'glass-panel text-white/75 hover:bg-white/10'
            )}
          >
            {cat}
          </button>
        ))}
      </nav>

      {/* Featured Banner */}
      <section>
        <div className="relative w-full h-64 rounded-3xl overflow-hidden shadow-2xl group">
          <img
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuDszQTeHbeNsJE6DVeucRqRrvLNWtyA65XLEltc5yUR4oQOM677ZFZrRmCyRNjLJTceKIrYTYl1Rin_17UwNFfjHYrRD2YUmFtIsV2Gh5Kn-WT9WfbOpyVhpwz8VcaTAdSfYkR9Qtt_ay_jvkAQ5m7Xy6EQOD-cU89H_sxyfJRB5FFSaLXAeljBLJozDdw5q9TrZ3Nf_XMWo3ogOtQgqDU5Pg6F0-x6d8QibJ3zDjYYXMXs5sOwyNKeJoejQaJeuouOc42hrLScSYI"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            alt="50% Off Your First Gourmet Order"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/45 to-transparent flex flex-col justify-center px-8 md:px-12">
            <span className="text-primary-fixed font-bold uppercase tracking-widest text-xs mb-2">
              Limited Time Offer • Code CRAVE50
            </span>
            <h2 className="font-display text-white text-3xl md:text-5xl max-w-md mb-6 leading-tight">
              50% Off Your Gourmet Order
            </h2>
            <button
              type="button"
              onClick={handleClaimBannerPromo}
              className="w-fit px-8 py-3.5 bg-primary text-white rounded-full font-bold shadow-lg active:scale-95 transition-all hover:brightness-110"
            >
              Claim Now
            </button>
          </div>
        </div>
      </section>

      {/* Trending Now */}
      <section>
        <div className="flex justify-between items-center mb-8">
          <h3 className="font-display text-3xl text-white">Trending Now</h3>
          <button
            type="button"
            onClick={() => setShowAllTrending((prev) => !prev)}
            className="text-primary font-bold flex items-center gap-1 hover:underline text-sm"
          >
            {showAllTrending ? 'Show Less' : 'View All'} <ArrowRight size={16} />
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {trendingList.map((restaurant) => (
            <Link
              key={restaurant.id}
              to={`/restaurant/${restaurant.id}`}
              className="glass-panel p-6 rounded-3xl flex gap-6 hover:bg-white/5 hover:border-primary/30 transition-all group"
            >
              <div className="w-32 h-32 md:w-40 md:h-40 rounded-2xl overflow-hidden shrink-0 shadow-xl group-hover:scale-105 transition-transform">
                <img
                  src={restaurant.image}
                  onError={(e) => {
                    e.currentTarget.src = FALLBACK_FOOD_IMG;
                  }}
                  className="w-full h-full object-cover"
                  alt={restaurant.name}
                />
              </div>
              <div className="flex-1 flex flex-col justify-center min-w-0">
                <div className="flex items-center gap-1 bg-white/10 w-fit px-2 py-1 rounded-lg mb-2">
                  <Star className="w-3 h-3 fill-primary text-primary" size={12} />
                  <span className="text-sm font-bold text-white">{restaurant.rating}</span>
                </div>
                <h4 className="font-display text-2xl text-white mb-1 truncate">{restaurant.name}</h4>
                <div className="flex items-center gap-3 text-white/65 text-sm mb-3">
                  <span className="flex items-center gap-1">
                    <Schedule size={14} /> {restaurant.deliveryTime}
                  </span>
                  <span>•</span>
                  <span>{restaurant.deliveryFee === 0 ? 'Free Delivery' : `$${restaurant.deliveryFee.toFixed(2)} Delivery`}</span>
                </div>
                <div className="flex gap-2">
                  <span className="px-2.5 py-0.5 bg-primary/15 text-primary-fixed rounded text-[10px] font-bold uppercase tracking-wider">
                    {restaurant.neighborhood}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Signature Dishes */}
      {filteredDishes.length > 0 && (
        <section>
          <div className="flex justify-between items-center mb-8">
            <h3 className="font-display text-3xl text-white">
              {activeCategory === 'All Foods' && !query ? 'Signature Dishes' : `Matching Dishes (${filteredDishes.length})`}
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredDishes.slice(0, activeCategory === 'All Foods' && !query ? 8 : 12).map(({ item, restaurant }) => (
              <MenuItemCard key={`${restaurant.id}-${item.id}`} item={item} restaurant={restaurant} />
            ))}
          </div>
        </section>
      )}

      {/* Nearby Restaurants + Filters */}
      <section>
        <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
          <h3 className="font-display text-3xl text-white">
            {activeCategory === 'All Foods' ? 'Nearby Restaurants' : `${activeCategory} Spots`}
          </h3>
          <div className="flex items-center gap-3">
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-bold text-primary hover:underline"
              >
                Reset ({activeFilterCount})
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowFilters((f) => !f)}
              className={cn(
                'px-4 py-3 border rounded-xl flex items-center gap-2 transition-all font-bold text-xs uppercase tracking-widest',
                showFilters || activeFilterCount > 0
                  ? 'bg-primary/20 border-primary text-white'
                  : 'bg-white/5 border-white/10 hover:bg-white/10 text-white'
              )}
            >
              <Tune size={16} /> Filter {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="glass-panel p-6 rounded-3xl mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-widest text-white/60 block mb-2">
                Price Tier
              </label>
              <div className="flex gap-1.5">
                {(['All', '$', '$$', '$$$'] as const).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setPriceFilter(tier)}
                    className={cn(
                      'flex-1 py-2 rounded-xl text-xs font-bold border transition-all',
                      priceFilter === tier
                        ? 'bg-primary border-primary text-white'
                        : 'bg-white/5 border-white/10 text-white/70'
                    )}
                  >
                    {tier}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-widest text-white/60 block mb-2">
                Dietary
              </label>
              <select
                value={dietaryFilter}
                onChange={(e) => setDietaryFilter(e.target.value)}
                className="w-full bg-[#1a0d0a] border border-white/15 rounded-xl px-3 py-2 text-sm text-white outline-none"
              >
                {['All', 'Vegetarian', 'Vegan', 'Gluten-Free', 'Spicy', 'High-Protein'].map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-widest text-white/60 block mb-2">
                Minimum Rating
              </label>
              <select
                value={minRating}
                onChange={(e) => setMinRating(Number(e.target.value))}
                className="w-full bg-[#1a0d0a] border border-white/15 rounded-xl px-3 py-2 text-sm text-white outline-none"
              >
                <option value={0}>Any Rating</option>
                <option value={4.6}>4.6★ & up</option>
                <option value={4.8}>4.8★ & up</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-widest text-white/60 block mb-2">
                Sort By
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="w-full bg-[#1a0d0a] border border-white/15 rounded-xl px-3 py-2 text-sm text-white outline-none"
              >
                <option value="rating">Top Rated</option>
                <option value="deliveryFee">Lowest Delivery Fee</option>
                <option value="reviews">Most Reviewed</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={() => setFreeDeliveryOnly((v) => !v)}
                className={cn(
                  'w-full py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all',
                  freeDeliveryOnly
                    ? 'bg-primary border-primary text-white'
                    : 'bg-white/5 border-white/10 text-white/75'
                )}
              >
                {freeDeliveryOnly ? '✓ Free Delivery Only' : 'Free Delivery Only'}
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredRestaurants.map((restaurant) => (
            <RestaurantCard key={restaurant.id} restaurant={restaurant} />
          ))}
          {filteredRestaurants.length === 0 && (
            <div className="col-span-full py-16 text-center glass-panel rounded-3xl space-y-4">
              <p className="text-white/75 text-lg">No restaurants match your current filters.</p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-6 py-3 coral-gradient rounded-full text-sm font-bold text-white"
              >
                Reset All Filters
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Neighborhood Delivery Zones FAB */}
      <button
        type="button"
        onClick={() => setShowZonesModal(true)}
        aria-label="View neighborhood delivery zones"
        className="fixed bottom-8 right-8 w-14 h-14 bg-primary text-white rounded-full shadow-2xl flex items-center justify-center hover:scale-110 active:scale-90 transition-all z-40"
      >
        <MapIcon size={24} />
      </button>

      {showZonesModal && (
        <div
          className="fixed inset-0 z-[90] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowZonesModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Delivery Zones and Kitchens"
            className="w-full max-w-lg bg-[#160b08] border border-white/15 rounded-3xl p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl text-white flex items-center gap-2">
                <MapPin className="text-primary" size={20} /> Partner Kitchen Zones
              </h3>
              <button
                type="button"
                onClick={() => setShowZonesModal(false)}
                aria-label="Close delivery zones"
                className="p-2 rounded-full bg-white/5 text-white/70 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
            <p className="text-sm text-white/65">
              Live delivery estimates across Metro City neighborhoods:
            </p>
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {restaurants.map((r) => (
                <Link
                  key={r.id}
                  to={`/restaurant/${r.id}`}
                  onClick={() => setShowZonesModal(false)}
                  className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/10 hover:border-primary/40 transition-all"
                >
                  <div>
                    <p className="font-bold text-white">{r.name}</p>
                    <p className="text-xs text-white/60">{r.neighborhood}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-primary">{r.deliveryTime}</p>
                    <p className="text-xs text-white/60">
                      {r.deliveryFee === 0 ? 'Free Delivery' : `$${r.deliveryFee.toFixed(2)} fee`}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
