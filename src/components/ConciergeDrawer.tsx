import React from 'react';
import { Sparkles, X, Send, Loader2, Plus, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { FALLBACK_FOOD_IMG, formatPrice } from '../lib/utils';

interface Recommendation {
  itemId: string;
  restaurantId: string;
  reason: string;
}

const PRESET_CRAVINGS = [
  'High-protein dinner under $35',
  'Spicy Asian noodles or sushi',
  'Vegan or vegetarian healthy bowl',
  'Cheesy wood-fired pizza',
];

export const ConciergeDrawer = () => {
  const { isConciergeOpen, setConciergeOpen, restaurants, addToCart } = useStore();
  const [query, setQuery] = React.useState('');
  const [isLoading, setIsLoading] = React.useState(false);
  const [summary, setSummary] = React.useState('');
  const [mode, setMode] = React.useState<'gemini' | 'local' | null>(null);
  const [recommendations, setRecommendations] = React.useState<Recommendation[]>([]);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isConciergeOpen) setConciergeOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isConciergeOpen, setConciergeOpen]);

  if (!isConciergeOpen) return null;

  const askConcierge = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed) return;
    setQuery(trimmed);
    setError('');
    setIsLoading(true);
    try {
      const res = await fetch('/api/ai/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not fetch recommendations');
      setSummary(data.summary || '');
      setMode(data.mode || 'local');
      setRecommendations(data.recommendations || []);
    } catch (err: any) {
      setError(err.message || 'Concierge unavailable right now');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] bg-black/70 backdrop-blur-sm flex justify-end"
      onClick={() => setConciergeOpen(false)}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="CraveFlow AI Craving Concierge"
        className="w-full max-w-md bg-[#140907] border-l border-white/10 h-full flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl coral-gradient flex items-center justify-center text-white shadow-lg shadow-primary/30">
              <Sparkles size={20} />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white">Craving Concierge</h2>
              <p className="text-xs text-white/60">Tell me your budget, mood, or dietary needs</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setConciergeOpen(false)}
            aria-label="Close Craving Concierge"
            className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/70 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-white/50 mb-3">Quick Prompts</p>
            <div className="flex flex-wrap gap-2">
              {PRESET_CRAVINGS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => askConcierge(preset)}
                  className="text-xs px-3 py-2 rounded-xl bg-white/5 border border-white/10 hover:border-primary/50 hover:bg-primary/10 text-white/85 transition-all text-left"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="p-4 rounded-2xl bg-red-500/15 border border-red-500/30 text-sm text-red-200">
              {error}
            </div>
          )}

          {isLoading && (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-white/70">
              <Loader2 className="animate-spin text-primary" size={28} />
              <p className="text-sm">Scanning partner kitchens...</p>
            </div>
          )}

          {!isLoading && summary && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-primary/10 border border-primary/25 text-sm text-white/90">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-primary-fixed">
                    {mode === 'gemini' ? 'Gemini AI Match' : 'Smart Menu Match'}
                  </span>
                </div>
                <p>{summary}</p>
              </div>

              <div className="space-y-3">
                {recommendations.map((rec) => {
                  const restaurant = restaurants.find((r) => r.id === rec.restaurantId);
                  const item = restaurant?.menu.find((m) => m.id === rec.itemId);
                  if (!restaurant || !item) return null;

                  return (
                    <div
                      key={`${rec.restaurantId}-${rec.itemId}`}
                      className="p-4 rounded-2xl bg-white/5 border border-white/10 flex gap-4 items-center"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        onError={(e) => {
                          e.currentTarget.src = FALLBACK_FOOD_IMG;
                        }}
                        className="w-16 h-16 rounded-xl object-cover shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-display font-bold text-sm text-white truncate">{item.name}</h4>
                          <span className="text-sm font-bold text-primary shrink-0">{formatPrice(item.price)}</span>
                        </div>
                        <Link
                          to={`/restaurant/${restaurant.id}`}
                          onClick={() => setConciergeOpen(false)}
                          className="text-xs text-primary-fixed hover:underline inline-flex items-center gap-1"
                        >
                          {restaurant.name} <ArrowRight size={10} />
                        </Link>
                        <p className="text-xs text-white/65 mt-1 line-clamp-2">{rec.reason}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => addToCart(item, restaurant)}
                        aria-label={`Add ${item.name} to bag`}
                        className="p-2.5 rounded-xl bg-primary text-white hover:brightness-110 shrink-0"
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            askConcierge(query);
          }}
          className="p-4 border-t border-white/10 bg-[#0f0605] flex gap-2"
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="E.g. Gluten-free under $25..."
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <button
            type="submit"
            disabled={isLoading || !query.trim()}
            aria-label="Send craving query"
            className="px-4 py-3 coral-gradient rounded-xl text-white font-bold disabled:opacity-50"
          >
            <Send size={16} />
          </button>
        </form>
      </aside>
    </div>
  );
};
