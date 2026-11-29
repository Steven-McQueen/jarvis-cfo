import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, Check, GripHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';
import { EarningsVsExpected, FinancialReports } from './ReportPanels';

const PROMPT = 'Compare NVDA and AMD over the last year and show me the risk';
const TOOLS = ['get_prices  NVDA, AMD', 'get_financials  NVDA  quarterly', 'get_earnings  NVDA  actual vs estimate', 'compute_risk  drawdown, volatility'];
const RANGES = [
  { key: '1M', n: 22 },
  { key: '3M', n: 64 },
  { key: '6M', n: 126 },
  { key: '1Y', n: 252 },
] as const;

// Illustrative, deterministic series (seeded), pinned to round end values.
function series(seed: number, n: number, end: number, vol: number): number[] {
  let s = seed;
  const rnd = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296) - 0.5;
  const z: number[] = [0];
  for (let i = 1; i < n; i++) z.push(z[i - 1] + rnd() * vol);
  // Low-pass the walk so the line reads as a trend with swings, not tick noise.
  const sm = z.map((_, i) => { let t = 0, c = 0; for (let k = -8; k <= 8; k++) { const j = i + k; if (j >= 0 && j < n) { t += z[j]; c++; } } return t / c; });
  z.splice(0, n, ...sm.map((v) => v - sm[0]));
  const target = Math.log(end / 100);
  return z.map((v, i) => 100 * Math.exp(v + (target - z[n - 1]) * (i / (n - 1))));
}
const N = 252;
const NVDA = series(7, N, 212, 0.11);
const AMD = series(19, N, 138, 0.10);
const VOL = Array.from({ length: N }, (_, i) => 0.35 + Math.abs(Math.sin(i * 1.7) * 0.4) + Math.abs(NVDA[i] - (NVDA[i - 1] ?? NVDA[i])) / 6);

const W = 640, H = 350, L = 50, R = 14, T = 14, B = 30;
const PW = W - L - R, PH = H - T - B;

function smooth(pts: [number, number][]): string {
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

function stats(a: number[]) {
  const ret = a[a.length - 1] / a[0] - 1;
  const steps = a.slice(1).map((v, i) => Math.log(v / a[i]));
  const mean = steps.reduce((x, y) => x + y, 0) / steps.length;
  const sd = Math.sqrt(steps.reduce((x, y) => x + (y - mean) ** 2, 0) / steps.length);
  let peak = a[0], dd = 0;
  const under = a.map((v) => { peak = Math.max(peak, v); const u = v / peak - 1; dd = Math.min(dd, u); return u; });
  return { ret, vol: sd * Math.sqrt(252), dd, under };
}
const pct = (v: number, plus = true) => `${v > 0 && plus ? '+' : ''}${(v * 100).toFixed(1)}%`;

function PriceChart({ range, built }: { range: (typeof RANGES)[number]; built: boolean }) {
  const [hover, setHover] = useState<number | null>(null);
  const [auto, setAuto] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const a = useMemo(() => { const s = NVDA.slice(-range.n); return s.map((v) => (v / s[0]) * 100); }, [range]);
  const b = useMemo(() => { const s = AMD.slice(-range.n); return s.map((v) => (v / s[0]) * 100); }, [range]);
  const vol = useMemo(() => VOL.slice(-range.n), [range]);
  const n = a.length;

  const lo = Math.min(...a, ...b), hi = Math.max(...a, ...b);
  const step = hi - lo > 80 ? 25 : hi - lo > 30 ? 10 : hi - lo > 12 ? 5 : 2;
  const yMin = Math.floor((lo - 1) / step) * step, yMax = Math.ceil((hi + 1) / step) * step;
  const ticks: number[] = [];
  for (let v = yMin; v <= yMax + 0.01; v += step) ticks.push(v);
  const x = (i: number) => L + (i / (n - 1)) * PW;
  const y = (v: number) => T + (1 - (v - yMin) / (yMax - yMin)) * PH;
  const pa = useMemo(() => a.map((v, i) => [x(i), y(v)] as [number, number]), [a, yMin, yMax]);
  const pb = useMemo(() => b.map((v, i) => [x(i), y(v)] as [number, number]), [b, yMin, yMax]);
  const maxVol = Math.max(...vol);
  const months = ['Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
  const label = (i: number) => {
    const day = range.n - 1 - i; // trading days before today
    const d = new Date(2026, 10, 27);
    d.setDate(d.getDate() - Math.round(day * 1.45));
    return d;
  };
  const xticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(f * (n - 1)));

  // Gentle auto-sweep of the crosshair until the person hovers.
  useEffect(() => {
    if (!built || hover !== null) return;
    let raf = 0;
    const t0 = performance.now();
    const loop = (t: number) => {
      const k = ((t - t0) / 9000) % 2;
      const f = k < 1 ? k : 2 - k;
      setAuto(Math.round((0.08 + 0.84 * f) * (n - 1)));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [built, hover, n]);

  const idx = Math.max(0, Math.min(n - 1, hover ?? auto));
  const dd = label(idx);
  const fmtDate = `${months[(dd.getMonth() + 1) % 12 === 0 ? 11 : dd.getMonth()] ?? ''} ${dd.getDate()}, ${dd.getFullYear()}`;
  const pxLeft = (x(idx) / W) * 100;
  const flip = pxLeft > 62;

  return (
    <div
      ref={wrap}
      className="relative"
      onMouseMove={(e) => {
        const r = wrap.current!.getBoundingClientRect();
        const f = ((e.clientX - r.left) / r.width) * W;
        setHover(Math.max(0, Math.min(n - 1, Math.round(((f - L) / PW) * (n - 1)))));
      }}
      onMouseLeave={() => setHover(null)}
    >
      <svg key={range.key} viewBox={`0 0 ${W} ${H}`} className="h-auto w-full select-none" aria-hidden="true">
        <defs>
          <linearGradient id="cd-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="hsl(var(--primary))" stopOpacity="0.22" />
            <stop offset="1" stopColor="hsl(var(--primary))" stopOpacity="0" />
          </linearGradient>
          <clipPath id="cd-reveal"><rect x={L} y="0" height={H} width={built ? PW + R : 0} style={{ transition: 'width 1.6s cubic-bezier(0.65,0,0.35,1)' }} /></clipPath>
        </defs>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="hsl(var(--border))" strokeOpacity="0.6" strokeDasharray="3 3" />
            <text x={L - 10} y={y(v) + 3.5} textAnchor="end" fontSize="10.5" fill="hsl(0 0% 50%)" fontFamily="Inter, sans-serif">{v}</text>
          </g>
        ))}
        {xticks.map((i) => (
          <text key={i} x={x(i)} y={H - 10} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} fontSize="10.5" fill="hsl(0 0% 50%)" fontFamily="Inter, sans-serif">
            {months[label(i).getMonth() === 0 ? 1 : label(i).getMonth()] ? ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][label(i).getMonth()] : ''}
          </text>
        ))}
        <g clipPath="url(#cd-reveal)">
          {vol.map((v, i) => (
            <rect key={i} x={x(i) - PW / n / 2 + 0.5} width={Math.max(1, PW / n - 1)} y={T + PH - (v / maxVol) * 44} height={(v / maxVol) * 44} fill="hsl(var(--muted-foreground))" opacity="0.22" />
          ))}
          <path d={`${smooth(pa)} L${x(n - 1)} ${T + PH} L${L} ${T + PH} Z`} fill="url(#cd-area)" />
          <path d={smooth(pb)} fill="none" stroke="hsl(var(--accent-cyan-text))" strokeWidth="1.6" strokeLinecap="round" opacity="0.9" />
          <path d={smooth(pa)} fill="none" stroke="hsl(var(--primary))" strokeWidth="2" strokeLinecap="round" />
        </g>
        {built && (
          <g style={{ opacity: 0, animation: 'as-fade 0.5s ease 1.5s forwards' }}>
            <line x1={x(idx)} x2={x(idx)} y1={T} y2={T + PH} stroke="hsl(var(--muted-foreground))" strokeOpacity="0.55" strokeDasharray="3 3" />
            <circle cx={x(idx)} cy={y(b[idx])} r="3.5" fill="hsl(var(--background))" stroke="hsl(var(--accent-cyan-text))" strokeWidth="1.6" />
            <circle cx={x(idx)} cy={y(a[idx])} r="4" fill="hsl(var(--background))" stroke="hsl(var(--primary))" strokeWidth="2" />
            <g transform={`translate(${x(n - 1)} ${y(a[n - 1])})`}>
              <circle r="4" fill="hsl(var(--primary))" />
              <circle r="4" fill="none" stroke="hsl(var(--primary))" className="as-ring" />
            </g>
          </g>
        )}
      </svg>
      {built && (
        <div
          className="pointer-events-none absolute top-3 min-w-[168px] rounded-lg border border-secondary bg-card p-3 shadow-lg"
          style={{ left: `${pxLeft}%`, transform: flip ? 'translateX(calc(-100% - 12px))' : 'translateX(12px)', transition: hover === null ? 'none' : 'left 60ms linear' }}
        >
          <div className="mb-2 text-xs text-muted-foreground">{fmtDate}</div>
          <div className="flex items-center justify-between gap-4 text-xs"><span className="flex items-center gap-1.5 text-muted-foreground"><i className="h-1.5 w-1.5 rounded-full bg-primary" />NVDA</span><span className="font-medium tabular-nums text-foreground">{a[idx].toFixed(1)}</span></div>
          <div className="mt-1 flex items-center justify-between gap-4 text-xs"><span className="flex items-center gap-1.5 text-muted-foreground"><i className="h-1.5 w-1.5 rounded-full" style={{ background: 'hsl(var(--accent-cyan-text))' }} />AMD</span><span className="font-medium tabular-nums text-foreground">{b[idx].toFixed(1)}</span></div>
          <div className="mt-1 flex items-center justify-between gap-4 text-xs"><span className="text-muted-foreground">Volume</span><span className="tabular-nums text-foreground">{(vol[idx] * 38).toFixed(1)}M</span></div>
        </div>
      )}
    </div>
  );
}

function Frame({ title, source, className, children, delay = 0 }: { title: string; source?: string; className?: string; children: React.ReactNode; delay?: number }) {
  return (
    <div className={cn('as-pop overflow-hidden rounded-lg border border-border bg-card', className)} style={{ ['--delay' as string]: `${delay}s` }}>
      <div className="flex items-center gap-2 border-b border-border px-3 py-2">
        <GripHorizontal className="h-3.5 w-3.5 text-dim" />
        <span className="text-xs font-semibold text-foreground">{title}</span>
        {source && <span className="ml-auto rounded border border-border px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-dim">{source}</span>}
      </div>
      {children}
    </div>
  );
}

/** Looping mock of the Workspace co-pilot, drawn in the style of the app's stock page. Sample data only. */
export function CopilotDemo({ active }: { active: boolean }) {
  const [chars, setChars] = useState(0);
  const [phase, setPhase] = useState(0); // 0 typing, 1 tools, 2 panels, 3 hold
  const [tool, setTool] = useState(0);
  const [loop, setLoop] = useState(0);
  const [rangeIdx, setRangeIdx] = useState(3);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!active) return;
    let t: ReturnType<typeof setTimeout>;
    if (phase === 0) {
      t = chars < PROMPT.length ? setTimeout(() => setChars((c) => c + 1), 30) : setTimeout(() => setPhase(1), 450);
    } else if (phase === 1) {
      t = tool < TOOLS.length ? setTimeout(() => setTool((x) => x + 1), 600) : setTimeout(() => setPhase(2), 500);
    } else if (phase === 2) {
      t = setTimeout(() => setPhase(3), 1800);
    } else {
      // Hold, cycling the range pills until the person takes over.
      t = setTimeout(() => {
        if (touched) return;
        setRangeIdx((r) => (r + 1) % RANGES.length);
      }, 4500);
    }
    return () => clearTimeout(t);
  }, [active, chars, phase, tool, rangeIdx, touched]);

  const range = RANGES[rangeIdx];
  const built = phase >= 2;
  const sa = useMemo(() => { const s = NVDA.slice(-range.n); return stats(s); }, [range]);
  const sb = useMemo(() => { const s = AMD.slice(-range.n); return stats(s); }, [range]);
  const dd = useMemo(() => sa.under, [sa]);
  const ddPath = useMemo(() => {
    const m = Math.min(...dd, -0.02);
    const k = Math.max(1, Math.floor(dd.length / 70));
    const ds = dd.filter((_, i) => i % k === 0 || i === dd.length - 1);
    return smooth(ds.map((u, i) => [(i / (ds.length - 1)) * 300, 4 + (u / m) * 52] as [number, number]));
  }, [dd]);

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-background">
      <div className="flex items-center gap-2 border-b border-border px-4 py-2.5">
        <span className="text-xs font-semibold text-foreground">Workspace</span>
        <span className="text-xs text-dim">/ NVDA vs AMD</span>
        <span className="ml-auto text-[11px] text-dim">Sample data</span>
      </div>

      {/* Composer */}
      <div className="border-b border-border p-3">
        <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3">
          <span className="min-h-[20px] flex-1 text-sm text-foreground">
            {PROMPT.slice(0, chars)}
            {phase === 0 && <span className="as-caret text-muted-foreground">|</span>}
            {chars === 0 && <span className="text-dim">Ask the co-pilot to build something</span>}
          </span>
          <span className="hidden rounded-md border border-border px-2 py-0.5 text-[11px] text-dim sm:inline">Local model</span>
          <span className={cn('flex h-7 w-7 items-center justify-center rounded-lg transition-colors', chars === PROMPT.length ? 'bg-foreground text-background' : 'bg-muted text-dim')}><ArrowUp className="h-4 w-4" /></span>
        </div>
        {phase >= 1 && (
          <ul className="mt-3 space-y-1.5 px-1 font-mono text-[11.5px]">
            {TOOLS.map((tl, i) => (
              <li key={tl} className={cn('flex items-center gap-2 transition-opacity duration-300', i < tool || phase > 1 ? 'opacity-100 text-muted-foreground' : i === tool ? 'opacity-100 text-foreground' : 'opacity-0')}>
                {i < tool || phase > 1 ? <Check className="h-3 w-3 text-primary" /> : <span className="h-3 w-3 animate-spin rounded-full border border-dim border-t-transparent" />}
                {tl}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Panels */}
      <div key={loop} className="grid min-h-[420px] items-start gap-3 p-3 lg:grid-cols-[1.7fr_1fr]">
        {built && (
          <div className="space-y-3">
          <Frame title="Price, rebased to 100" source="price feed">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-3">
              <div className="flex items-center gap-5 text-xs">
                <div><div className="flex items-center gap-1.5 text-muted-foreground"><i className="h-1.5 w-1.5 rounded-full bg-primary" />NVDA</div><div className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">{pct(sa.ret)} <span className="text-[11px] font-normal text-dim">{range.key}</span></div></div>
                <div><div className="flex items-center gap-1.5 text-muted-foreground"><i className="h-1.5 w-1.5 rounded-full" style={{ background: 'hsl(var(--accent-cyan-text))' }} />AMD</div><div className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">{pct(sb.ret)} <span className="text-[11px] font-normal text-dim">{range.key}</span></div></div>
              </div>
              <div className="flex gap-0.5 rounded-lg bg-muted/60 p-0.5">
                {RANGES.map((r, i) => (
                  <button key={r.key} type="button" onClick={() => { setRangeIdx(i); setTouched(true); }} className={cn('rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors', i === rangeIdx ? 'bg-card text-foreground shadow-sm' : 'text-dim hover:text-foreground')}>{r.key}</button>
                ))}
              </div>
            </div>
            <div className="px-2 pb-2 pt-1"><PriceChart range={range} built={built} /></div>
          </Frame>
          <Frame title="NVDA drawdown" source="computed" delay={0.95}>
            <div className="px-4 pb-4 pt-3">
              <svg key={range.key} viewBox="0 0 300 60" preserveAspectRatio="none" className="h-20 w-full" aria-hidden="true">
                <line x1="0" x2="300" y1="4" y2="4" stroke="hsl(var(--border))" strokeDasharray="3 3" />
                <path d={`${ddPath} L300 4 L0 4 Z`} fill="hsl(var(--negative) / 0.14)" />
                <path pathLength={100} className="as-draw" style={{ ['--len' as string]: 100, ['--dur' as string]: '1.4s', ['--delay' as string]: '0.9s' }} d={ddPath} fill="none" stroke="hsl(var(--negative) / 0.8)" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
              </svg>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{sa.dd > -0.005 ? 'No meaningful drawdown in this window. Try a longer range.' : `NVDA returned more but fell ${pct(Math.abs(sa.dd), false)} from its peak at worst. Hover the chart to read any day.`}</p>
            </div>
          </Frame>
          </div>
        )}
        {built && (
          <div className="space-y-3">
          <Frame title="Key numbers" source="computed" delay={0.35}>
            <table className="w-full text-xs">
              <thead><tr className="text-dim"><th className="px-4 py-2 text-left font-normal" /><th className="px-4 py-2 text-right font-normal">NVDA</th><th className="px-4 py-2 text-right font-normal">AMD</th></tr></thead>
              <tbody>
                {[['Return', sa.ret, sb.ret, true], ['Volatility', sa.vol, sb.vol, false], ['Max drawdown', sa.dd, sb.dd, false]].map(([l, p, q, plus], i) => (
                  <tr key={l as string} className="as-fade border-t border-border" style={{ ['--delay' as string]: `${0.7 + i * 0.15}s` }}>
                    <td className="px-4 py-2.5 text-muted-foreground">{l as string}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-foreground">{pct(p as number, plus as boolean)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-foreground">{pct(q as number, plus as boolean)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Frame>
          <Frame title="Earnings vs expected" source="estimates" delay={0.55}>
            <EarningsVsExpected />
          </Frame>
          </div>
        )}
        {built && (
          <div className="lg:col-span-2">
          <Frame title="Financial reports" source="filings" delay={0.75}>
            <FinancialReports />
          </Frame>
          </div>
        )}
        {!built && <div className="col-span-full flex items-center justify-center text-xs text-dim">Panels will appear here</div>}
      </div>
      <p className="border-t border-border px-4 py-2 text-[11px] text-dim">Illustration with sample data. In the app every figure comes from a tool and shows its source.</p>
    </div>
  );
}
