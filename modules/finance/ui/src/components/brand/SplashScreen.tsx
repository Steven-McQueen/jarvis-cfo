import { useCallback, useEffect, useState } from 'react';
import { API_BASE_URL } from '@/config/api';
import { markSplashShown } from '@/lib/onboarding';
import { AlphaStreamMark } from '@/components/brand/AlphaStreamMark';
import { ChromaWordmark } from '@/components/motion/ChromaWordmark';
import { SignalField } from '@/components/motion/SignalField';
import '@/styles/onboarding.css';
import '@/styles/motion.css';

const STAGES = [
  'Waking the local engine',
  'Connecting your models',
  'Loading your workspace',
  'Ready',
];

const MIN_MS = 2600;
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
 * Start screen shown when the app opens, right before the workspace or sign-in.
 * The wordmark assembles itself (ChromaWordmark) over a faint constellation while
 * the local backend answers its health check (never longer than MAX_MS), then
 * the screen fades out. Click or press a key to skip.
 */
export function SplashScreen({ onDone }: { onDone: () => void }) {
  const [stage, setStage] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [offline, setOffline] = useState(false);
  const [settled, setSettled] = useState(false);
  const onSettled = useCallback(() => setSettled(true), []);

  useEffect(() => {
    let cancelled = false;
    const started = Date.now();
    const timers: ReturnType<typeof setTimeout>[] = [];

    // Cycle through stages while we wait.
    [0, 900, 1800].forEach((ms, i) => timers.push(setTimeout(() => !cancelled && setStage(i), ms)));

    const finish = () => {
      if (cancelled) return;
      setStage(3);
      timers.push(setTimeout(() => !cancelled && setLeaving(true), 500));
      timers.push(
        setTimeout(() => {
          if (cancelled) return;
          markSplashShown();
          onDone();
        }, 1050),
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

  const progress = ((stage + 1) / STAGES.length) * 100;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="AlphaStream Intelligence is starting"
      onClick={skip}
      onKeyDown={skip}
      tabIndex={0}
      className={`as-grain fixed inset-0 z-[100] flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-background text-foreground outline-none ${leaving ? 'as-splash-out' : ''}`}
    >
      <SignalField tone="frost" density={0.55} opacity={0.35} speed={0.6} interactive={false} />
      <div className="as-splash-vignette pointer-events-none absolute inset-0" />

      <div className="relative z-[2] flex flex-col items-center">
        <ChromaWordmark
          text="AlphaStream"
          mark={<AlphaStreamMark />}
          onSettled={onSettled}
          className="text-[clamp(44px,7.4vw,96px)]"
        />
        <p
          className={`mt-5 font-label text-[11px] uppercase tracking-[0.32em] text-muted-foreground transition-opacity duration-700 ${settled ? 'opacity-100' : 'opacity-0'}`}
        >
          Intelligence, on your machine
        </p>
      </div>

      <div
        className={`absolute bottom-14 left-1/2 z-[2] w-[min(360px,80vw)] -translate-x-1/2 transition-opacity duration-700 ${settled ? 'opacity-100' : 'opacity-0'}`}
      >
        <div className="relative h-px w-full overflow-hidden bg-border">
          <div
            className="absolute inset-y-0 left-0 bg-ember transition-[width] duration-700 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mt-3 flex items-center justify-between font-label text-[10.5px] uppercase tracking-[0.14em] text-muted-foreground">
          <span>
            {STAGES[stage]}
            <span className="as-caret text-ember">_</span>
          </span>
          <span className="tabular-nums">
            {String(stage + 1).padStart(2, '0')}/{String(STAGES.length).padStart(2, '0')}
          </span>
        </div>
        {offline && <p className="mt-2 text-xs text-warning">Engine not answering yet. Opening anyway.</p>}
      </div>

      <p className="absolute bottom-5 z-[2] font-label text-[10px] uppercase tracking-[0.18em] text-muted-foreground/60">
        Click anywhere to skip
      </p>
    </div>
  );
}
