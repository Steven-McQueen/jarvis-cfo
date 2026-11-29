import { createContext, useCallback, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import { authFetch } from '@/lib/authFetch';

interface WatchlistContextType {
  watchlist: string[];
  addToWatchlist: (ticker: string) => void;
  removeFromWatchlist: (ticker: string) => void;
  isInWatchlist: (ticker: string) => boolean;
  toggleWatchlist: (ticker: string) => void;
}

const WatchlistContext = createContext<WatchlistContextType | undefined>(undefined);

const STORAGE_KEY = 'watchlist';
const DEFAULT_WATCHLIST = ['ASML', 'NVDA', 'MSFT', 'AMZN'];
// When the finance app runs inside AlphaStream Intelligence, the menu shows the
// same list and listens for this message to stay up to date.
const MESSAGE_TYPE = 'alphastream-watchlist';

function readLocal(): string[] | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return null;
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed.map(String) : null;
  } catch {
    return null;
  }
}

function writeLocal(list: string[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    /* storage unavailable */
  }
}

function notifyParent(list: string[]) {
  try {
    if (window.parent !== window) {
      window.parent.postMessage({ type: MESSAGE_TYPE, tickers: list }, window.location.origin);
    }
  } catch {
    /* not embedded */
  }
}

/**
 * The watchlist lives in the database (per user), so it follows you across
 * computers and web addresses. The browser copy is a cache and the fallback
 * when the backend has no database.
 */
export function WatchlistProvider({ children }: { children: ReactNode }) {
  const [watchlist, setWatchlist] = useState<string[]>(() => readLocal() ?? DEFAULT_WATCHLIST);
  const listRef = useRef<string[]>(watchlist);
  const serverOk = useRef(false);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const saveToServer = useCallback((list: string[]) => {
    if (!serverOk.current) return;
    queue.current = queue.current
      .then(() =>
        authFetch('/api/watchlist', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tickers: list }),
        }),
      )
      .catch(() => {
        /* the browser copy still has it; the next change retries */
      });
  }, []);

  const commit = useCallback(
    (next: string[]) => {
      listRef.current = next;
      setWatchlist(next);
      writeLocal(next);
      saveToServer(next);
      notifyParent(next);
    },
    [saveToServer],
  );

  // Load from the server once. A user with no saved list yet keeps the
  // browser's list (or the default one) and saves it as their first list.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await authFetch('/api/watchlist');
        if (!res.ok) return;
        const data: { saved: boolean; tickers: string[] } = await res.json();
        if (cancelled) return;
        serverOk.current = true;
        if (data.saved) {
          listRef.current = data.tickers;
          setWatchlist(data.tickers);
          writeLocal(data.tickers);
          notifyParent(data.tickers);
        } else {
          saveToServer(listRef.current);
          notifyParent(listRef.current);
        }
      } catch {
        /* backend unreachable or no database: stay on the browser copy */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [saveToServer]);

  const addToWatchlist = (ticker: string) => {
    commit([...new Set([...listRef.current, ticker])]);
  };

  const removeFromWatchlist = (ticker: string) => {
    commit(listRef.current.filter((t) => t !== ticker));
  };

  const isInWatchlist = (ticker: string) => watchlist.includes(ticker);

  const toggleWatchlist = (ticker: string) => {
    const current = listRef.current;
    commit(current.includes(ticker) ? current.filter((t) => t !== ticker) : [...current, ticker]);
  };

  return (
    <WatchlistContext.Provider
      value={{ watchlist, addToWatchlist, removeFromWatchlist, isInWatchlist, toggleWatchlist }}
    >
      {children}
    </WatchlistContext.Provider>
  );
}

export function useWatchlist() {
  const ctx = useContext(WatchlistContext);
  if (!ctx) throw new Error('useWatchlist must be used within WatchlistProvider');
  return ctx;
}
