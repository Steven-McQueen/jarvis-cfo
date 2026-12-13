import { useEffect, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { AMD_CANDLES, NVDA_CANDLES, RANGES, type Range } from './sampleData';

const W = 760, H = 380, L = 52, R = 14, T = 14, B = 30;
const PW = W - L - R, PH = H - T - B;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Trading-day calendar ending on the last sample day, skipping weekends. */
const LAST_DAY = new Date(2026, 10, 27);
export function tradingDay(fromEnd: number) {
  const d = new Date(LAST_DAY);
  let left = fromEnd;
  while (left > 0) {
    d.setDate(d.getDate() - 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) left -= 1;
  }
  return d;
}
export const fmtDate = (d: Date) => `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
const pct = (v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(1)}%`;

/** Normalized performance comparison: both series rebased to 0% at the start of the range. */
export function PerformanceChart({ range, onRange, built }: { range: Range; onRange: (i: number) => void; built: boolean }) {
  const [hover, setHover] = useState<number | null>(null);
  const [auto, setAuto] = useState(0);

  const { a, b } = useMemo(() => {
    const norm = (cs: { c: number }[]) => {
      const s = cs.slice(-range.n);
      const raw = s.map((c) => (c.c / s[0].c - 1) * 100);
      const w = range.n > 150 ? 4 : range.n > 100 ? 3 : range.n > 40 ? 2 : 1;
      const sm = raw.map((_, i) => {
        const part = raw.slice(Math.max(0, i - w), Math.min(raw.length, i + w + 1));
        return part.reduce((acc, v) => acc + v, 0) / part.length;
      });
      sm[sm.length - 1] = raw[raw.length - 1]; // end value matches the figures in the text
      return sm;
    };
    return { a: norm(NVDA_CANDLES), b: norm(AMD_CANDLES) };
  }, [range]);
  const n = a.length;

  const all = [...a, ...b];
  const lo = Math.min(...all), hi = Math.max(...all);
  const step = hi - lo > 120 ? 40 : hi - lo > 60 ? 20 : hi - lo > 30 ? 10 : hi - lo > 12 ? 5 : 2;
  const yMin = Math.floor(Math.min(lo, 0) / step) * step, yMax = Math.ceil(Math.max(hi, 0) / step) * step;
  const ticks: number[] = [];
  for (let v = yMin; v <= yMax + 0.01; v += step) ticks.push(v);
  const x = (i: number) => L + (i / (n - 1)) * PW;
  const y = (v: number) => T + (1 - (v - yMin) / (yMax - yMin)) * PH;
  // Smooth curve through the points using midpoint quadratic segments.
  const path = (s: number[]) => {
    const pts = s.map((v, i) => [x(i), y(v)]);
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      d += ` Q${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
    }
    const last = pts[pts.length - 1];
    return `${d} L${last[0].toFixed(1)} ${last[1].toFixed(1)}`;
  };

  useEffect(() => {
    if (!built || hover !== null) return;
    let raf = 0;
    const t0 = performance.now();
    const loop = (t: number) => {
      const k = ((t - t0) / 12000) % 2;
      setAuto(Math.round((0.08 + 0.92 * (k < 1 ? k : 2 - k)) * (n - 1)));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [built, hover, n]);

  const idx = Math.max(0, Math.min(n - 1, hover ?? auto));
  const xt = [0, 0.2, 0.4, 0.6, 0.8, 1].map((f) => Math.round(f * (n - 1)));
  const leftPct = (x(idx) / W) * 100;
  const flip = leftPct > 62;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-1 pb-3">
        <span className="text-sm font-semibold text-foreground">Performance comparison</span>
        <span className="text-xs text-dim">Normalized to 0% at start</span>
        <div className="ml-auto flex items-center gap-1">
          {RANGES.map((r, i) => (
            <button
              key={r.key}
              type="button"
              onClick={() => onRange(i)}
              className={cn(
                'rounded-full px-3 py-1 text-xs transition-colors',
                r.key === range.key ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground',
              )}
            >
              {r.key}
            </button>
          ))}
        </div>
      </div>

      <div
        className="relative"
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * W;
          setHover(Math.max(0, Math.min(n - 1, Math.round(((px - L) / PW) * (n - 1)))));
        }}
      >
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label="Normalized performance of NVDA and AMD (sample data)">
          {ticks.map((v) => (
            <g key={v}>
              <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="hsl(var(--border))" strokeDasharray={v === 0 ? '0' : '2 4'} strokeOpacity={v === 0 ? 0.9 : 0.6} />
              <text x={L - 8} y={y(v) + 3} textAnchor="end" fontSize="10" fill="hsl(var(--muted-foreground))">{v}%</text>
            </g>
          ))}
          {xt.map((i) => {
            const d = tradingDay(n - 1 - i);
            return (
              <text key={i} x={x(i)} y={H - 8} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} fontSize="10" fill="hsl(var(--muted-foreground))">
                {range.n <= 64 ? `${MONTHS[d.getMonth()]} ${d.getDate()}` : `${MONTHS[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`}
              </text>
            );
          })}
          <path d={path(b)} fill="none" stroke="hsl(var(--foreground) / 0.62)" strokeWidth="1.6" strokeLinejoin="round" pathLength={1} className={built ? 'as-draw' : ''} style={{ ['--len' as string]: 1, ['--dur' as string]: '1.8s' }} />
          <path d={path(a)} fill="none" stroke="hsl(var(--primary))" strokeWidth="1.8" strokeLinejoin="round" pathLength={1} className={built ? 'as-draw' : ''} style={{ ['--len' as string]: 1, ['--dur' as string]: '1.8s', ['--delay' as string]: '0.15s' }} />
          <line x1={x(idx)} x2={x(idx)} y1={T} y2={T + PH} stroke="hsl(var(--foreground) / 0.3)" strokeDasharray="3 3" />
          <circle cx={x(idx)} cy={y(b[idx])} r="3.5" fill="hsl(var(--background))" stroke="hsl(var(--foreground) / 0.8)" strokeWidth="1.5" />
          <circle cx={x(idx)} cy={y(a[idx])} r="3.5" fill="hsl(var(--background))" stroke="hsl(var(--primary))" strokeWidth="1.5" />
        </svg>
        <div
          className="pointer-events-none absolute top-3 min-w-[150px] rounded-lg border border-border bg-card/95 px-3 py-2 text-[11px] shadow-sm"
          style={flip ? { right: `${100 - leftPct + 2}%` } : { left: `${leftPct + 2}%` }}
        >
          <p className="mb-1 text-dim">{fmtDate(tradingDay(n - 1 - idx))}</p>
          <p className="flex items-center justify-between gap-4"><span className="flex items-center gap-1.5 text-foreground"><span className="h-1.5 w-1.5 rounded-full bg-primary" />NVDA</span><span className="tabular-nums text-foreground">{pct(a[idx])}</span></p>
          <p className="flex items-center justify-between gap-4"><span className="flex items-center gap-1.5 text-foreground"><span className="h-1.5 w-1.5 rounded-full bg-foreground/60" />AMD</span><span className="tabular-nums text-foreground">{pct(b[idx])}</span></p>
        </div>
      </div>

      <div className="flex items-center justify-center gap-5 pt-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-primary" />NVDA {pct(a[n - 1])}</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-foreground/60" />AMD {pct(b[n - 1])}</span>
      </div>
    </div>
  );
}
