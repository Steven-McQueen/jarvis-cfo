// Jarvis CFO: the Finance section. Shows the AlphaStream finance app, which
// the Jarvis server serves at /finance-app (see server/finance_mount.py), so it
// lives inside the Jarvis window and uses the keys from Settings > Finance.
import { useEffect, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { getBase } from '../lib/api';

// Jarvis CFO: the finance app is laid out for wide screens, so it is shown
// scaled down, the same as browser zoom at this factor (0.65 = 65%).
const FINANCE_SCALE = 0.65;

export function FinancePage() {
  const src = `${getBase()}/finance-app/`;
  const [status, setStatus] = useState<'checking' | 'ok' | 'down'>('checking');
  const [reloadKey, setReloadKey] = useState(0);

  // Jarvis CFO: the servers can take a while to start or wake up after sleep.
  // Keep checking every few seconds and only show the frame once the app
  // answers, so the window never sticks on a "refused to connect" page.
  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let tries = 0;
    setStatus('checking');
    const check = () => {
      Promise.all([
        fetch(`${getBase()}/finance-app/`, { cache: 'no-store' }),
        fetch(`${getBase()}/finance-api/`, { cache: 'no-store' }),
      ])
        .then(([app, api]) => {
          if (cancelled) return;
          if (app.ok && api.ok) { setStatus('ok'); return; }
          throw new Error('not ready');
        })
        .catch(() => {
          if (cancelled) return;
          tries += 1;
          // After about 20 s, say so; keep trying in the background.
          if (tries >= 7) setStatus('down');
          timer = setTimeout(check, 3000);
        });
    };
    check();
    return () => { cancelled = true; if (timer) clearTimeout(timer); };
  }, [reloadKey]);

  return (
    <div className="flex flex-col h-full w-full" style={{ background: 'var(--color-bg)' }}>
      {status === 'down' && (
        <div
          className="flex items-center justify-between gap-3 px-4 py-2 text-xs"
          style={{ borderBottom: '1px solid var(--color-border)', color: 'var(--color-warning)' }}
        >
          <span>
            The finance app is not answering yet. It keeps trying; if this stays, open AlphaStream
            Intelligence from its desktop shortcut, which starts it.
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
        {status === 'ok' && <iframe
          key={reloadKey}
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
        />}
      </div>
    </div>
  );
}
