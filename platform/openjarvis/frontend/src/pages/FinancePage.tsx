// Jarvis CFO: the Finance section. Shows the AlphaStream finance app, which
// the Jarvis server serves at /finance-app (see server/finance_mount.py), so it
// lives inside the Jarvis window and uses the keys from Settings > Finance.
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { Loader2, RefreshCw } from 'lucide-react';
import { getBase } from '../lib/api';

// Jarvis CFO: the finance app is laid out for wide screens, so it is shown
// scaled down, the same as browser zoom at this factor (0.65 = 65%).
const FINANCE_SCALE = 0.65;

export function FinancePage() {
  const [status, setStatus] = useState<'checking' | 'ok' | 'down'>('checking');
  const [reloadKey, setReloadKey] = useState(0);
  // /finance/watchlist opens that page inside the finance app, and
  // /finance?stock=NVDA opens that stock's detail (used by the menu's Watchlist).
  const location = useLocation();
  const sub = location.pathname.replace(/^\/finance\/?/, '');
  const stock = new URLSearchParams(location.search).get('stock');
  const src = `${getBase()}/finance-app/${sub}${stock ? `?stock=${encodeURIComponent(stock)}` : ''}`;
  // A new navigation with ?stock= reloads the frame even for the same URL.
  const frameKey = `${reloadKey}-${stock ? location.key : ''}`;

  useEffect(() => {
    let cancelled = false;
    setStatus('checking');
    fetch(`${getBase()}/finance-api/`)
      .then((r) => { if (!cancelled) setStatus(r.ok ? 'ok' : 'down'); })
      .catch(() => { if (!cancelled) setStatus('down'); });
    return () => { cancelled = true; };
  }, [reloadKey]);

  return (
    <div className="flex flex-col h-full w-full" style={{ background: 'var(--color-bg)' }}>
      {status === 'down' && (
        <div
          className="flex items-center justify-between gap-3 px-4 py-2 text-xs"
          style={{ borderBottom: '1px solid var(--color-border)', color: 'var(--color-warning)' }}
        >
          <span>
            The finance backend is not running, so live data will not load. Open AlphaStream
            Intelligence from its desktop shortcut, or run scripts\start-finance.ps1.
          </span>
          <button
            onClick={() => setReloadKey((k) => k + 1)}
            className="flex items-center gap-1 px-2 py-1 rounded cursor-pointer"
            style={{ border: '1px solid var(--color-border)', color: 'var(--color-text-secondary)' }}
          >
            <RefreshCw size={12} /> Retry
          </button>
        </div>
      )}
      {status === 'checking' && (
        <div className="flex items-center gap-2 px-4 py-2 text-xs" style={{ color: 'var(--color-text-tertiary)' }}>
          <Loader2 size={12} className="animate-spin" /> Connecting to Finance
        </div>
      )}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        <iframe
          key={frameKey}
          title="Finance"
          src={src}
          className="absolute top-0 left-0 border-0"
          style={{
            width: `${100 / FINANCE_SCALE}%`,
            height: `${100 / FINANCE_SCALE}%`,
            transform: `scale(${FINANCE_SCALE})`,
            transformOrigin: '0 0',
          }}
          allow="clipboard-read; clipboard-write; fullscreen"
        />
      </div>
    </div>
  );
}
