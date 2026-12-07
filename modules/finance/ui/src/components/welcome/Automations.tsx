import { useEffect, useRef, useState } from 'react';
import { BellRing, Newspaper, Send } from 'lucide-react';
import { cn } from '@/lib/utils';

const LOOP_MS = 18000;

interface Ev {
  at: number;
  label: string;
  icon: typeof Newspaper;
  title: string;
  text: string;
}

const EVENTS: Ev[] = [
  {
    at: 7.5,
    label: '07:30',
    icon: Newspaper,
    title: 'Morning brief',
    text: 'Overnight: US futures +0.4%. NVDA +1.2% pre-market. Your holdings are set to open +0.6%. AMD reports after the close.',
  },
  {
    at: 12.7,
    label: '12:40',
    icon: BellRing,
    title: 'Risk alert',
    text: 'NVDA is down 3.1% in the last hour, past the 3% line you set. It sits 8.4% below its one-year high.',
  },
  {
    at: 18,
    label: '18:00',
    icon: Send,
    title: 'Evening digest',
    text: 'Portfolio +0.3% today. AMD beat estimates by 4.1%. The full write-up is waiting in your Workspace.',
  },
];

const CHARS_PER_HOUR = 46;

function fmt(t: number) {
  const h = Math.floor(t) % 24;
  const m = Math.floor((t % 1) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function Automations({ active }: { active: boolean }) {
  const [t, setT] = useState(0);
  const raf = useRef(0);

  useEffect(() => {
    if (!active) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setT(24);
      return;
    }
    const start = performance.now();
    const tick = (now: number) => {
      const p = ((now - start) % (LOOP_MS + 2200)) / LOOP_MS;
      setT(Math.min(1, p) * 24);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [active]);

  const hours = Array.from({ length: 25 }, (_, i) => i);

  return (
    <div className="space-y-6">
      {/* Schedule rail */}
      <div className="rounded-lg border border-border bg-card p-5">
        <div className="mb-4 flex items-center justify-between text-xs">
          <span className="font-semibold uppercase tracking-[0.14em] text-dim">Today, on schedule</span>
          <span className="font-mono tabular-nums text-foreground">{fmt(t)}</span>
        </div>
        <div className="relative h-16">
          <div className="absolute inset-x-0 top-7 h-px bg-border" />
          <div className="absolute left-0 top-7 h-px bg-foreground/60" style={{ width: `${(t / 24) * 100}%` }} />
          {hours.map((h) => (
            <div key={h} className="absolute top-7" style={{ left: `${(h / 24) * 100}%` }}>
              <div className={cn('w-px bg-border', h % 6 === 0 ? 'h-2.5' : 'h-1.5')} />
              {h % 6 === 0 && <span className="absolute left-1/2 top-4 -translate-x-1/2 text-[10px] tabular-nums text-dim">{String(h).padStart(2, '0')}</span>}
            </div>
          ))}
          {EVENTS.map((ev) => {
            const fired = t >= ev.at;
            const near = t >= ev.at && t < ev.at + 0.9;
            return (
              <div key={ev.label} className="absolute top-0 -translate-x-1/2" style={{ left: `${(ev.at / 24) * 100}%` }}>
                <div
                  className={cn(
                    'relative flex h-6 w-6 items-center justify-center rounded-full border bg-background transition-all duration-500',
                    fired ? 'border-foreground/60 text-foreground' : 'border-border text-dim',
                    near && 'scale-110',
                  )}
                >
                  <ev.icon className="h-3 w-3" strokeWidth={1.6} />
                  {near && <span className="as-node-pulse pointer-events-none absolute inset-0 rounded-full border border-foreground/40" />}
                </div>
                <div className={cn('mx-auto h-4 w-px transition-colors duration-500', fired ? 'bg-foreground/50' : 'bg-border')} />
              </div>
            );
          })}
          <div className="absolute top-5 -translate-x-1/2" style={{ left: `${(t / 24) * 100}%` }}>
            <div className="h-5 w-px bg-primary" />
            <div className="-ml-[3px] -mt-0.5 h-[7px] w-[7px] rounded-full bg-primary" />
          </div>
        </div>
      </div>

      {/* Delivered messages */}
      <div className="grid gap-4 md:grid-cols-[1fr_220px]">
        <div className="rounded-lg border border-border bg-card p-5">
          <div className="mb-4 flex items-center justify-between text-xs">
            <span className="font-semibold uppercase tracking-[0.14em] text-dim">Delivered to you</span>
            <span className="text-dim">Telegram, locked to you only</span>
          </div>
          <div className="min-h-[300px] space-y-3">
            {EVENTS.map((ev) => {
              if (t < ev.at) return null;
              const n = Math.min(ev.text.length, Math.floor((t - ev.at) * CHARS_PER_HOUR));
              const typing = n < ev.text.length;
              return (
                <div key={ev.label} className="as-pop rounded-lg border border-border bg-background p-3.5">
                  <div className="mb-1.5 flex items-center gap-2 text-xs">
                    <ev.icon className="h-3.5 w-3.5 text-foreground" strokeWidth={1.6} />
                    <span className="font-semibold text-foreground">{ev.title}</span>
                    <span className="ml-auto font-mono tabular-nums text-dim">{ev.label}</span>
                  </div>
                  <p className="text-[13px] leading-relaxed text-muted-foreground">
                    {ev.text.slice(0, n)}
                    {typing && <span className="as-caret ml-px inline-block h-3 w-px translate-y-0.5 bg-foreground" />}
                  </p>
                </div>
              );
            })}
            {t < EVENTS[0].at && <p className="pt-6 text-center text-xs text-dim">Quiet until the first routine runs.</p>}
          </div>
        </div>
        <div className="space-y-3 text-[13px] leading-relaxed text-muted-foreground">
          <p><span className="font-semibold text-foreground">You set it once.</span> A time, a line you care about, a place to receive it.</p>
          <p><span className="font-semibold text-foreground">It speaks up rarely.</span> Silence means nothing crossed your lines.</p>
          <p className="text-xs text-dim">Sample schedule and sample numbers.</p>
        </div>
      </div>
    </div>
  );
}
