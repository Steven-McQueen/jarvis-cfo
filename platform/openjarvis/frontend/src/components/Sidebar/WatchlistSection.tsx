// Jarvis CFO: the menu's Watchlist section. Lists the favorite stocks saved in
// the finance app (stored in the database) with price and day change. Clicking
// a stock opens its detail in Finance; the heading opens the full Watchlist page.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { ChevronDown, ChevronRight, Star } from 'lucide-react';
import { getBase } from '../../lib/api';

interface Quote {
  ticker: string;
  price?: number | null;
  change1D?: number | null;
}

const COLLAPSED_KEY = 'alphastream.menu.watchlist.collapsed';
const REFRESH_MS = 60_000;
const MESSAGE_TYPE = 'alphastream-watchlist';

type Status = 'loading' | 'ok' | 'empty' | 'down';

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === '1';
  } catch {
    return false;
  }
}

export function WatchlistSection() {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [status, setStatus] = useState<Status>('loading');
  const timer = useRef<number | null>(null);

  const loadPrices = useCallback(async (tickers: string[]) => {
    if (tickers.length === 0) {
      setQuotes([]);
      setStatus('empty');
      return;
    }
    try {
      const res = await fetch(
        `${getBase()}/finance-api/api/watchlist/prices?tickers=${encodeURIComponent(tickers.join(','))}`,
      );
      if (!res.ok) throw new Error(String(res.status));
      const data: Quote[] = await res.json();
      // Keep the saved order and show a row even when a price is missing.
      const byTicker = new Map(data.map((q) => [q.ticker, q]));
      setQuotes(tickers.map((t) => byTicker.get(t) ?? { ticker: t }));
      setStatus('ok');
    } catch {
      setStatus('down');
    }
  }, []);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(`${getBase()}/finance-api/api/watchlist`);
      if (!res.ok) throw new Error(String(res.status));
      const data: { tickers: string[] } = await res.json();
      await loadPrices(data.tickers ?? []);
    } catch {
      setStatus('down');
    }
  }, [loadPrices]);

  useEffect(() => {
    if (collapsed) return;
    refresh();
    const tick = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    timer.current = window.setInterval(tick, REFRESH_MS);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [collapsed, refresh]);

  // The finance app tells the menu when the watchlist changes.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      const msg = e.data as { type?: string; tickers?: unknown };
      if (msg?.type !== MESSAGE_TYPE || !Array.isArray(msg.tickers)) return;
      loadPrices(msg.tickers.map(String));
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [loadPrices]);

  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem(COLLAPSED_KEY, next ? '1' : '0');
    } catch {
      /* storage unavailable */
    }
  };

  const Chevron = collapsed ? ChevronRight : ChevronDown;

  return (
    <div className="px-2 pt-2 pb-1" style={{ borderTop: '1px solid var(--color-border)' }}>
      <div className="flex items-center gap-1 px-1">
        <button
          onClick={toggle}
          className="p-1 rounded cursor-pointer"
          style={{ color: 'var(--color-text-tertiary)' }}
          aria-label={collapsed ? 'Show watchlist' : 'Hide watchlist'}
        >
          <Chevron size={14} />
        </button>
        <button
          onClick={() => navigate('/finance/watchlist')}
          className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.08em] cursor-pointer"
          style={{ color: 'var(--color-text-tertiary)' }}
          title="Open the full watchlist"
        >
          <Star size={12} />
          Watchlist
        </button>
      </div>

      {!collapsed && (
        <div className="mt-1 max-h-[184px] overflow-y-auto">
          {status === 'loading' && (
            <p className="px-3 py-1.5 text-xs" style={{ color: 'var(--color-text-tertiary)' }}>
              Loading...
            </p>
          )}
          {status === 'empty' && (
            <p className="px-3 py-1.5 text-xs" style={{ color: 'var(--color-text-tertiary)' }}>
              No favorites yet. Star stocks in Finance to see them here.
            </p>
          )}
          {status === 'down' && (
            <p className="px-3 py-1.5 text-xs" style={{ color: 'var(--color-text-tertiary)' }}>
              Watchlist unavailable. Finance is not running or has no database.
            </p>
          )}
          {status === 'ok' &&
            quotes.map((q) => {
              const change = typeof q.change1D === 'number' ? q.change1D : null;
              return (
                <button
                  key={q.ticker}
                  onClick={() => navigate(`/finance?stock=${encodeURIComponent(q.ticker)}`)}
                  className="flex w-full items-center gap-2 px-3 py-1.5 rounded-lg text-left cursor-pointer"
                  style={{ color: 'var(--color-text-secondary)' }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--color-bg-secondary)')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                >
                  <span className="text-xs font-semibold w-14 truncate" style={{ color: 'var(--color-text)' }}>
                    {q.ticker}
                  </span>
                  <span className="text-xs tabular-nums">
                    {typeof q.price === 'number' ? q.price.toFixed(2) : '-'}
                  </span>
                  <span
                    className="ml-auto text-xs tabular-nums"
                    style={{
                      color:
                        change === null
                          ? 'var(--color-text-tertiary)'
                          : change >= 0
                            ? 'var(--color-success)'
                            : 'var(--color-error)',
                    }}
                  >
                    {change === null ? '-' : `${change >= 0 ? '+' : ''}${change.toFixed(2)}%`}
                  </span>
                </button>
              );
            })}
        </div>
      )}
    </div>
  );
}
