import React from 'react';
import { ChevronLeft, ChevronRight, Sparkles, Pizza, Fish, Sandwich, IceCream, ArrowDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { RestaurantCard } from '../components/RestaurantCard';
import { MenuItemCard } from '../components/MenuItemCard';
import { useStore } from '../store/useStore';

export const Home = () => {
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const { restaurants, setConciergeOpen } = useStore();

  const categories = [
    {
      name: 'Pizza',
      exploreCategory: 'Pizza',
      icon: Pizza,
      img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDp5a1VZG2tR-ETmFSYC-nuwiZpWC_-iE8cqOUtiI1tRI5lKtpWcwAxwZzf02kITHIHo7ZgWPuOnBxqR9897RLpS5y_6cU3YyEMS2Gv2PZH4fp9erFVsmdZN_zPY5JpmOC5UMOE1C99AJCTnhNS_69ZoE8cUqBbmJh4V-_s8G2YETyPg7y6JaEr4WYZLrBfOE0svf_tMbRiGrNcxnN1PW_-gD593ILLX2Yzrqht3iHxgeNuHWVECGDoMryLpks8Zct6B6W8Fo8ZCjg',
    },
    {
      name: 'Sushi & Asian',
      exploreCategory: 'Asian',
      icon: Fish,
      img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAcnwGaPDnOsi4avTHN1x1IvUbZ_UnI23R-idZeZiLEAfYsLIGStNuDLN4zVIuG2buxilTw6KQL7_b_BwNm3DdSTUcOTdaU-80lvh9OJTKVJ9jlcuzN1qcvtxNvIqjyXwgwh4jyHtVQL8Qn0G6aUsHqoHKfM3FlWvOjZXDgTT1lEFCK2giKdZKtCYED2ovVu8zpd1NX6FX1J4W6I4FYja4VZWseugWXKWx0S80KwlFVx9CL9tro7mOr_b2YI_AjNKcRF-DATLz1jZ0',
    },
    {
      name: 'Burgers',
      exploreCategory: 'Burgers',
      icon: Sandwich,
      img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDF7oeawAOFiqaA9WMS2frjn2ptbf4T-REQqBIiZb1Scu2MoqbBms0PW3ikWH1T13Mtqx4mn8aUurcZGszgzRVafTdx-vOxaI8EWXmY5j5NgKNYbbR_MMcYKrYzFkjxpk_-9KLBfbxgzJwVEiSlkGYkV8WN1AEK2c_utpyqtZafo2-Qt9j3AZ_Ae6t-zZX3IsXA70MgtX9xpho0O1q9Zbl5ITouIeLbGppNo309fiTDOVUoZ39vGU0eI8V4yJUL-ATFlHH_ivtjBBU',
    },
    {
      name: 'Desserts',
      exploreCategory: 'Desserts',
      icon: IceCream,
      img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAFlSxps8DjlxWG8FSGnzd3zO5Pgf3HUnzdLBIice7AJGaoy9xLekr3klh-RMx6XzfjJLKLNP_rhpr8KxlEBu972cHi6UKMGeywl3ZvyW2RR0CoQcwX9vjZ1ZVPZG6EsJXF-SUwqtg5lJvqwzDai2AoWRY5gottks1_qza95gPmpTZgifRa68idFeDNleAEE5rj_TtDR8CxR3JccodaMGY1qyp0V_wdreAsTNuxpuL12bJkDk9FmlGEcGTbcRwf2ZRPx3gJL8LC_yE',
    },
  ];

  const featuredPairs = React.useMemo(() => {
    const seen = new Set<string>();
    const pairs: Array<{ item: (typeof restaurants)[number]['menu'][number]; restaurant: (typeof restaurants)[number] }> = [];
    for (const restaurant of restaurants) {
      for (const item of restaurant.menu) {
        if ((item.trending || item.bestseller) && !seen.has(item.id)) {
          seen.add(item.id);
          pairs.push({ item, restaurant });
        }
      }
    }
    return pairs;
  }, [restaurants]);

  const scrollCarousel = (direction: 'left' | 'right') => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({
      left: direction === 'left' ? -360 : 360,
      behavior: 'smooth',
    });
  };

  const scrollToFeatured = () => {
    document.getElementById('featured-selections')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="pb-24">
      {/* Hero Section */}
      <section className="relative h-[80vh] flex items-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuAbL5AV5jyGPUuhvZ5j0Pg19jrwXkjonTSfcAInuYgX60p9gj5C2vepxwbEPIvJXtVgNXX4Yye2fscQyNALxFDUxja_d3m3QCoTBvu2Mxd-VKyNUoPBNXB6-3d6uLgiFbCfToi-rQrQmggDG_0CiX5penzWv88THBCGFBZwZ2K59DBGnW21qHX5BUSzvBUpt93CV34buXICriO8OQ2RN77km6obxPaKzap9CuBmTkDuNuNVkcPXOS3Ac-AckHWXvFpy7178492dRy8"
            alt="Hero Food"
            className="w-full h-full object-cover opacity-60 scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/35 to-[#0f0705]" />
        </div>
        <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-8 w-full text-center">
          <h1 className="font-display text-[48px] md:text-[80px] leading-[1.05] mb-6 text-white tracking-tighter">
            Taste the <span className="text-primary italic">Extraordinary.</span>
          </h1>
          <p className="font-sans text-white/80 mb-8 text-lg md:text-xl max-w-2xl mx-auto leading-relaxed">
            Experience culinary excellence delivered with surgical precision and artistic flair. Your favorite restaurants, reimagined for your home.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/explore"
              className="px-10 py-5 coral-gradient text-white font-display font-bold rounded-full shadow-lg shadow-primary/30 hover:scale-105 active:scale-95 transition-all"
            >
              Order Now
            </Link>
            <button
              type="button"
              onClick={scrollToFeatured}
              className="px-8 py-5 glass-panel text-white font-display font-medium rounded-full hover:bg-white/10 active:scale-95 transition-all flex items-center gap-2"
            >
              <ArrowDown size={18} />
              View Menu
            </button>
            <button
              type="button"
              onClick={() => setConciergeOpen(true)}
              className="px-8 py-5 glass-panel border-primary/40 text-primary-fixed font-display font-medium rounded-full hover:bg-primary/15 active:scale-95 transition-all flex items-center gap-2"
            >
              <Sparkles size={18} className="text-primary" />
              AI Craving Match
            </button>
          </div>
        </div>
      </section>

      {/* Category Bento Grid */}
      <section className="max-w-7xl mx-auto px-6 md:px-8 -mt-20 relative z-20">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {categories.map((cat) => (
            <Link
              key={cat.name}
              to={`/explore?category=${encodeURIComponent(cat.exploreCategory)}`}
              className="group relative aspect-square glass-panel rounded-2xl overflow-hidden cursor-pointer hover:border-primary/50 transition-all duration-300"
            >
              <img
                src={cat.img}
                alt={cat.name}
                className="absolute inset-0 w-full h-full object-cover opacity-65 group-hover:scale-110 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
              <div className="absolute bottom-4 left-4">
                <cat.icon className="text-primary mb-2" size={24} />
                <h3 className="font-display text-xl text-white font-bold">{cat.name}</h3>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Carousel */}
      <section id="featured-selections" className="mt-20">
        <div className="max-w-7xl mx-auto px-6 md:px-8 mb-8 flex justify-between items-end">
          <div>
            <span className="text-primary font-bold tracking-widest uppercase text-xs">Curated For You</span>
            <h2 className="font-display text-4xl text-white mt-1">Featured Selections</h2>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => scrollCarousel('left')}
              aria-label="Scroll featured dishes left"
              className="w-10 h-10 rounded-full glass-panel flex items-center justify-center text-white hover:bg-primary/20 transition-all"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              onClick={() => scrollCarousel('right')}
              aria-label="Scroll featured dishes right"
              className="w-10 h-10 rounded-full glass-panel flex items-center justify-center text-white hover:bg-primary/20 transition-all"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
        <div
          ref={scrollRef}
          className="flex gap-6 px-6 md:px-8 overflow-x-auto hide-scrollbar pb-8 max-w-7xl mx-auto scroll-smooth"
        >
          {featuredPairs.map(({ item, restaurant }) => (
            <div key={item.id} className="min-w-[300px] sm:min-w-[320px] flex">
              <div className="w-full">
                <MenuItemCard item={item} restaurant={restaurant} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Top Restaurants */}
      <section className="max-w-7xl mx-auto px-6 md:px-8 mt-16">
        <div className="flex justify-between items-end mb-8">
          <h2 className="font-display text-4xl text-white">Top Rated Restaurants</h2>
          <Link to="/explore" className="text-primary font-bold text-sm hover:underline">
            Explore All
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {restaurants.map((restaurant) => (
            <RestaurantCard key={restaurant.id} restaurant={restaurant} />
          ))}
        </div>
      </section>
    </div>
  );
};
