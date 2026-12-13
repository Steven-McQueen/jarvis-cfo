import { useLocation } from 'react-router-dom';
import { useState, useRef, useEffect } from 'react';
import {
  Search,
  LayoutGrid,
  FileText,
  Newspaper,
  Sparkles,
  SlidersHorizontal,
  CalendarClock,
  Landmark,
  Star,
  PieChart,
  Target,
  NotebookPen,
} from 'lucide-react';
import { OrbitDock, type OrbitDockItem } from '@/components/motion/OrbitDock';
import { useMarket } from '@/contexts/MarketContext';
import { useStockDetail } from '@/contexts/StockDetailContext';
import { API_BASE_URL } from '@/config/api';
import { cn } from '@/lib/utils';

// The main navigation, shown in the orbit dock (Monochrome Lab redesign).
const NAV_TABS: OrbitDockItem[] = [
  { id: '/', to: '/', label: 'Overview', icon: LayoutGrid },
  { id: '/workspace', to: '/workspace', label: 'Workspace', icon: FileText },
  { id: '/news', to: '/news', label: 'News', icon: Newspaper },
  { id: '/intelligence', to: '/intelligence', label: 'Intelligence', icon: Sparkles },
  { id: '/screener', to: '/screener', label: 'Screener', icon: SlidersHorizontal },
  { id: '/earnings', to: '/earnings', label: 'Earnings', icon: CalendarClock },
  { id: '/politicians', to: '/politicians', label: 'Politicians', icon: Landmark },
  { id: '/watchlist', to: '/watchlist', label: 'Watchlist', icon: Star },
  { id: '/portfolio', to: '/portfolio', label: 'Portfolio', icon: PieChart },
  { id: '/optimizer', to: '/optimizer', label: 'Optimizer', icon: Target },
  { id: '/notebook', to: '/notebook', label: 'Notebook', icon: NotebookPen },
];

/* ── VIX → Score mapping ── */
// Score: +100 (extreme bullish, VIX=10) → 0 (neutral, VIX=17.5) → -100 (extreme bearish, VIX=40)
const vixToScore = (vix: number): number => {
  const neutral = 17.5;
  const bullRange = neutral - 10;   // 7.5
  const bearRange = 40 - neutral;   // 22.5
  const raw = vix <= neutral
    ? ((neutral - vix) / bullRange) * 100
    : ((neutral - vix) / bearRange) * 100;
  return Math.max(-100, Math.min(100, raw));
};

/* ── VIX Sentiment Indicator ── */
function SentimentIndicator() {
  const { indices } = useMarket();
  const vixIndex = indices.find((i) => i.symbol === 'VIX' || i.symbol === '^VIX');
  const vixValue = vixIndex?.value ?? 18;
  const score = vixToScore(vixValue); // +100 to -100

  // Sentiment label based on score thresholds
  let sentimentLabel: string;
  let sentimentColor: string;
  if (score >= 73) {
    sentimentLabel = 'Extreme Bullish';
    sentimentColor = 'text-positive';
  } else if (score >= 47) {
    sentimentLabel = 'Bullish';
    sentimentColor = 'text-positive';
  } else if (score >= 20) {
    sentimentLabel = 'Moderately Bullish';
    sentimentColor = 'text-positive';
  } else if (score > 0) {
    sentimentLabel = 'Mildly Bullish';
    sentimentColor = 'text-positive/80';
  } else if (score > -11) {
    sentimentLabel = 'Neutral';
    sentimentColor = 'text-muted-foreground';
  } else if (score > -33) {
    sentimentLabel = 'Mildly Bearish';
    sentimentColor = 'text-amber-400';
  } else if (score > -56) {
    sentimentLabel = 'Moderately Bearish';
    sentimentColor = 'text-orange-400';
  } else if (score > -78) {
    sentimentLabel = 'Bearish';
    sentimentColor = 'text-negative';
  } else if (score > -100) {
    sentimentLabel = 'Very Bearish';
    sentimentColor = 'text-red-500';
  } else {
    sentimentLabel = 'Extreme Bearish';
    sentimentColor = 'text-red-500';
  }

  // Left-anchored magnitude meter: bars fill from the LEFT edge rightward,
  // length = sentiment strength. Green when bullish, red when bearish.
  //   score 0    → no bars filled (neutral)
  //   score ±100 → all bars filled
  // Full width now serves a single direction, so resolution is doubled
  // versus the old center-diverging design (10 units per bar instead of 20).
  const TOTAL_BARS = 10;
  const unitsPerBar = 100 / TOTAL_BARS; // 10 score units per bar
  const fillBars = Math.abs(score) / unitsPerBar; // 0 to TOTAL_BARS

  function getBarColor(barIndex: number): string {
    // barIndex 0 = leftmost. Fill grows left → right.
    const fullColor = score >= 0 ? 'bg-positive' : 'bg-red-400';
    const partialColor = score >= 0 ? 'bg-positive/60' : 'bg-red-400/60';
    const filled = Math.floor(fillBars);
    if (barIndex < filled) return fullColor;
    // Partially filled leading bar
    if (barIndex === filled && fillBars - filled >= 0.5) return partialColor;
    return 'bg-secondary';
  }

  // All bars same height — straight vertical bars, no curve
  const BAR_HEIGHT = 14;

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-end gap-[2px] h-4">
        {Array.from({ length: TOTAL_BARS }).map((_, i) => (
          <div
            key={i}
            className={cn('w-[3px] rounded-[1px] transition-colors', getBarColor(i))}
            style={{ height: `${BAR_HEIGHT}px` }}
          />
        ))}
      </div>
      <span className={cn('text-xs font-medium whitespace-nowrap', sentimentColor)}>
        {sentimentLabel}
      </span>
    </div>
  );
}

/* ── Stock Search Widget ── */
interface SearchResult {
  ticker: string;
  name: string;
  price?: number;
  change1D?: number;
}

function StockSearch() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const { openStockDetail } = useStockDetail();
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(e.target as Node)
      ) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (value: string) => {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (value.trim().length < 1) {
      setResults([]);
      setShowDropdown(false);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `${API_BASE_URL}/api/universe/search?q=${encodeURIComponent(value.trim())}`
        );
        if (res.ok) {
          const data = await res.json();
          setResults(data);
          setShowDropdown(true);
        }
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    }, 250);
  };

  const handleSelect = (stock: SearchResult) => {
    openStockDetail({
      ticker: stock.ticker,
      name: stock.name,
      price: stock.price ?? 0,
      change1D: stock.change1D ?? 0,
    } as any);
    setQuery('');
    setShowDropdown(false);
  };

  return (
    <div className="relative">
      <div className="relative flex items-center">
        <Search className="absolute left-2.5 h-3.5 w-3.5 text-dim pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          onFocus={() => results.length > 0 && setShowDropdown(true)}
          placeholder="Search stocks..."
          aria-label="Search stocks"
          className="peer h-8 w-8 cursor-pointer rounded-[9px] border border-border bg-card/70 pl-8 pr-3 text-xs text-foreground placeholder:text-transparent transition-[width,border-color] duration-200 focus:w-48 focus:cursor-text focus:outline-none focus:border-foreground/40 focus:placeholder:text-dim min-[1500px]:w-44 min-[1500px]:cursor-text min-[1500px]:placeholder:text-dim 2xl:w-56"
        />
      </div>

      {showDropdown && (
        <div
          ref={dropdownRef}
          className="absolute top-full mt-1 left-0 w-80 max-h-72 overflow-y-auto rounded-lg border border-secondary bg-card shadow-xl z-50"
        >
          {loading ? (
            <div className="px-4 py-3 text-xs text-dim">Searching...</div>
          ) : results.length === 0 ? (
            <div className="px-4 py-3 text-xs text-dim">No results found</div>
          ) : (
            results.map((r) => (
              <button
                key={r.ticker}
                onClick={() => handleSelect(r)}
                className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-muted transition-colors text-left"
              >
                <div>
                  <span className="text-sm font-semibold text-foreground font-mono">{r.ticker}</span>
                  <span className="ml-2 text-xs text-muted-foreground truncate">{r.name}</span>
                </div>
                {r.price != null && (
                  <div className="text-right">
                    <span className="text-xs text-soft font-mono">${r.price.toFixed(2)}</span>
                    {r.change1D != null && (
                      <span
                        className={cn(
                          'ml-2 text-xs font-medium',
                          r.change1D >= 0 ? 'text-positive' : 'text-negative'
                        )}
                      >
                        {r.change1D >= 0 ? '+' : ''}
                        {r.change1D.toFixed(2)}%
                      </span>
                    )}
                  </div>
                )}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

/* ── Market Status Badge ── */
function MarketStatusBadge() {
  const { marketState } = useMarket();
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <span className="text-xs text-dim whitespace-nowrap">
      Markets {marketState.status} &middot; {dateStr}, EDT
    </span>
  );
}

/* ── Main SecondaryNav ── */
export function SecondaryNav() {
  const location = useLocation();
  const currentPath = location.pathname === '/finance' ? '/' : location.pathname;
  const activeId = NAV_TABS.find((t) => t.id === currentPath)?.id;

  return (
    <nav aria-label="Pages" className="flex h-14 items-center justify-between gap-4 border-b border-border bg-background px-4">
      {/* The dock scrolls sideways when the window is too narrow for every page. */}
      <div className="relative flex h-full min-w-0 items-start overflow-x-auto overflow-y-hidden pt-[7px] scrollbar-none">
        <OrbitDock items={NAV_TABS} activeId={activeId} className="orbit-dock--app" />
      </div>

      {/* Right side: Sentiment + Search + Market Status */}
      <div className="flex items-center gap-4 shrink-0">
        {/* The dock and search come first; these come back when there is room for all of them */}
        <div className="hidden min-[2240px]:flex"><SentimentIndicator /></div>
        <StockSearch />
        <div className="hidden min-[2400px]:flex"><MarketStatusBadge /></div>
      </div>
    </nav>
  );
}
