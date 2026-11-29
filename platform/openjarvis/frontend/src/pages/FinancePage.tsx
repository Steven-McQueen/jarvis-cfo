// Jarvis CFO: the Finance section. Shows the AlphaStream finance app, which
// the Jarvis server serves at /finance-app (see server/finance_mount.py), so it
// lives inside the Jarvis window and uses the keys from Settings > Finance.
import { useEffect, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { getBase } from '../lib/api';

// `page` opens the finance app on one of its own pages, e.g. "watchlist".
export function FinancePage({ page = '' }: { page?: string }) {
  const src = `${getBase()}/finance-app/${page}`;
  const [status, setStatus] = useState<'checking' | 'ok' | 'down'>('checking');
  const [reloadKey, setReloadKey] = useState(0);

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
      <iframe
        key={`${page}:${reloadKey}`}
        title={page ? `Finance ${page}` : 'Finance'}
        src={src}
        className="flex-1 w-full border-0"
        allow="clipboard-read; clipboard-write; fullscreen"
      />
    </div>
  );
}
