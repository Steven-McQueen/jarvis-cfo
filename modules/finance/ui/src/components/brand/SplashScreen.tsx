import { useEffect, useState } from 'react';
import { API_BASE_URL } from '@/config/api';
import { markSplashShown } from '@/lib/onboarding';
import '@/styles/onboarding.css';

const STAGES = [
  'Waking the local engine',
  'Connecting your models',
  'Loading your workspace',
  'Ready',
];

const MIN_MS = 2400;
const MAX_MS = 7000;

async function backendReady(): Promise<boolean> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 2500);
    const res = await fetch(`${API_BASE_URL}/health`, { signal: ctrl.signal });
    clearTimeout(t);
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Start screen shown when the app opens. It animates the logo while the local
 * backend answers its health check (never longer than MAX_MS), then fades out.
 */
export function SplashScreen({ onDone }: { onDone: () => void }) {
  const [stage, setStage] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const started = Date.now();
    const timers: ReturnType<typeof setTimeout>[] = [];

    // Cycle through stages while we wait.
    [0, 800, 1600].forEach((ms, i) => timers.push(setTimeout(() => !cancelled && setStage(i), ms)));

    const finish = () => {
      if (cancelled) return;
      setStage(3);
      timers.push(setTimeout(() => !cancelled && setLeaving(true), 450));
      timers.push(
        setTimeout(() => {
          if (cancelled) return;
          markSplashShown();
          onDone();
        }, 1000),
      );
    };

    (async () => {
      let ok = false;
      while (!cancelled && Date.now() - started < MAX_MS) {
        ok = await backendReady();
        if (ok) break;
        await new Promise((r) => setTimeout(r, 700));
      }
      if (cancelled) return;
      setOffline(!ok);
      const wait = Math.max(0, MIN_MS - (Date.now() - started));
      timers.push(setTimeout(finish, wait));
    })();

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [onDone]);

  const skip = () => {
    markSplashShown();
    setLeaving(true);
    setTimeout(onDone, 400);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="AlphaStream Intelligence is starting"
      onClick={skip}
      onKeyDown={skip}
      tabIndex={0}
      className={`fixed inset-0 z-[100] flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-background text-foreground ${leaving ? 'as-splash-out' : ''}`}
    >
      <div className="as-grid-bg absolute inset-0" />
      <div className="as-glow absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-[60%]" />

      <div className="relative flex flex-col items-center">
        <div className="relative h-28 w-28 text-primary">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={0.9} strokeLinecap="round" strokeLinejoin="round" className="h-full w-full" aria-hidden="true">
            <path
              pathLength={100}
              className="as-draw"
              style={{ ['--len' as string]: 100, ['--dur' as string]: '1.1s' }}
              d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"
            />
            <path
              pathLength={100}
              className="as-draw"
              style={{ ['--len' as string]: 100, ['--dur' as string]: '0.9s', ['--delay' as string]: '0.9s' }}
              d="M7 15.5l3.5-3.5 2.5 2 3.5-4.5"
            />
            <circle cx="16.5" cy="9.5" r="1.25" fill="currentColor" stroke="none" className="as-pop" style={{ ['--delay' as string]: '1.7s' }} />
            <circle cx="16.5" cy="9.5" r="1.25" fill="none" stroke="currentColor" strokeWidth={0.4} className="as-ring" style={{ animationDelay: '1.9s' }} />
          </svg>
        </div>

        <h1
          className="as-rise mt-8 text-3xl tracking-tight"
          style={{ fontFamily: 'var(--font-page-heading)', ['--delay' as string]: '1.2s' }}
        >
          AlphaStream <span className="text-primary">Intelligence</span>
        </h1>
        <p className="as-fade mt-2 text-sm text-muted-foreground" style={{ ['--delay' as string]: '1.6s' }}>
          Your AI finance workspace. Local first.
        </p>

        <div className="as-fade mt-10 w-64" style={{ ['--delay' as string]: '1.4s' }}>
          <div className="relative h-px w-full overflow-hidden bg-border">
            <div
              className="as-scan absolute inset-y-0 left-0 overflow-hidden bg-primary transition-all duration-700 ease-out"
              style={{ width: `${((stage + 1) / STAGES.length) * 100}%` }}
            />
          </div>
          <div className="mt-3 flex h-5 items-center justify-between font-mono text-xs text-muted-foreground">
            <span>{STAGES[stage]}<span className="as-caret text-primary">_</span></span>
            <span className="tabular-nums">{String(stage + 1).padStart(2, '0')}/{String(STAGES.length).padStart(2, '0')}</span>
          </div>
          {offline && (
            <p className="mt-2 text-xs text-warning">Engine not answering yet. Opening anyway.</p>
          )}
        </div>
      </div>

      <p className="absolute bottom-6 text-xs text-muted-foreground/70">Click anywhere to skip</p>
    </div>
  );
}
