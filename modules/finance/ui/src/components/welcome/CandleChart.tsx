import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { NVDA_CANDLES, RANGES, stats, wma, type Range } from './sampleData';

const W = 760, H = 420, L = 56, R = 14, T = 14, B = 28;
const PW = W - L - R, PH = H - T - B;
const MA_ALL = wma(NVDA_CANDLES.map((c) => c.c), 50);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function dayLabel(offsetFromEnd: number) {
  const d = new Date(2026, 10, 27);
  d.setDate(d.getDate() - Math.round(offsetFromEnd * 1.45));
  return d;
}
const money = (v: number) => `$${v.toFixed(2)}`;

/** Candlestick price panel in the style of the stock page: header, range pills, MA overlay, volume, crosshair, OHLC strip. */
export function CandleChart({ range, onRange, built }: { range: Range; onRange: (i: number) => void; built: boolean }) {
  const [mode, setMode] = useState<'candle' | 'line'>('candle');
  const [hover, setHover] = useState<number | null>(null);
  const [auto, setAuto] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);

  const data = useMemo(() => NVDA_CANDLES.slice(-range.n), [range]);
  const ma = useMemo(() => MA_ALL.slice(-range.n), [range]);
  const n = data.length;
  const lo0 = Math.min(...data.map((d) => d.l)), hi0 = Math.max(...data.map((d) => d.h));
  const step = hi0 - lo0 > 80 ? 40 : hi0 - lo0 > 40 ? 20 : hi0 - lo0 > 16 ? 10 : 5;
  const yMin = Math.floor(lo0 / step) * step, yMax = Math.ceil(hi0 / step) * step;
  const ticks: number[] = [];
  for (let v = yMin; v <= yMax + 0.01; v += step) ticks.push(v);
  const x = (i: number) => L + ((i + 0.5) / n) * PW;
  const y = (v: number) => T + (1 - (v - yMin) / (yMax - yMin)) * PH;
  const cw = Math.max(1.2, (PW / n) * 0.62);
  const maxV = Math.max(...data.map((d) => d.v));
  const st = useMemo(() => stats(data.map((d) => d.c)), [data]);
  const last = data[n - 1];

  useEffect(() => {
    if (!built || hover !== null) return;
    let raf = 0;
    const t0 = performance.now();
    const loop = (t: number) => {
      const k = ((t - t0) / 11000) % 2;
      setAuto(Math.round((0.1 + 0.8 * (k < 1 ? k : 2 - k)) * (n - 1)));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [built, hover, n]);

  const idx = Math.max(0, Math.min(n - 1, hover ?? auto));
  const cur = data[idx];
  const d = dayLabel(n - 1 - idx);
  const pxLeft = (x(idx) / W) * 100;
  const flip = pxLeft > 60;
  const xt = [0, 0.2, 0.4, 0.6, 0.8, 1].map((f) => Math.round(f * (n - 1)));
  const maPath = ma.map((v, i) => (v == null ? null : `${x(i).toFixed(1)} ${y(v).toFixed(1)}`)).filter(Boolean).map((p, i) => `${i ? 'L' : 'M'}${p}`).join(' ');
  const linePath = data.map((c, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(c.c).toFixed(1)}`).join(' ');
  const hi52 = Math.max(...NVDA_CANDLES.map((c) => c.h)), lo52 = Math.min(...NVDA_CANDLES.map((c) => c.l));
  const up = st.ret >= 0;

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 pt-3">
        <div>
          <div className="flex items-baseline gap-2 text-xs text-muted-foreground"><span className="font-semibold text-foreground">NVDA</span>NVIDIA Corporation<span className="text-dim">sample data</span></div>
          <div className="mt-1 flex items-baseline gap-3">
            <span className="text-3xl font-semibold tabular-nums text-foreground">{money(last.c)}</span>
            <span className={cn('text-sm font-medium tabular-nums', up ? 'text-positive' : 'text-negative')}>{up ? '+' : ''}{(st.ret * 100).toFixed(2)}% <span className="text-dim font-normal">{range.key}</span></span>
          </div>
        </div>
        <div className="flex gap-0.5 rounded-lg bg-muted/60 p-0.5">
          {RANGES.map((r, i) => (
            <button key={r.key} type="button" onClick={() => onRange(i)} className={cn('rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors', r.key === range.key ? 'bg-card text-foreground shadow-sm' : 'text-dim hover:text-foreground')}>{r.key}</button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 px-4 pt-3">
        <div className="flex gap-0.5 rounded-lg bg-muted/60 p-0.5 text-[11px] font-medium">
          {(['line', 'candle'] as const).map((m) => (
            <button key={m} type="button" onClick={() => setMode(m)} className={cn('rounded-md px-2.5 py-1 transition-colors', mode === m ? 'bg-card text-foreground shadow-sm' : 'text-dim hover:text-foreground')}>{m === 'line' ? 'Line' : 'Candlestick'}</button>
          ))}
        </div>
        <span className="rounded-lg border border-border px-2.5 py-1 text-[11px] text-muted-foreground">Weighted Moving Average (50)</span>
      </div>

      <div
        ref={wrap}
        className="relative mt-2 px-1"
        onMouseMove={(e) => {
          const r = wrap.current!.getBoundingClientRect();
          const f = ((e.clientX - r.left) / r.width) * W;
          setHover(Math.max(0, Math.min(n - 1, Math.round(((f - L) / PW) * n - 0.5))));
        }}
        onMouseLeave={() => setHover(null)}
      >
        <svg key={`${range.key}-${mode}`} viewBox={`0 0 ${W} ${H}`} className="h-auto w-full select-none" aria-hidden="true">
          <defs>
            <clipPath id="cc-reveal"><rect x={L} y="0" height={H} width={built ? PW + R : 0} style={{ transition: 'width 1.8s cubic-bezier(0.65,0,0.35,1)' }} /></clipPath>
            <linearGradient id="cc-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="hsl(var(--primary))" stopOpacity="0.2" /><stop offset="1" stopColor="hsl(var(--primary))" stopOpacity="0" /></linearGradient>
          </defs>
          {ticks.map((v) => (
            <g key={v}>
              <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="hsl(var(--border))" strokeOpacity="0.55" strokeDasharray="3 3" />
              <text x={L - 8} y={y(v) + 3.5} textAnchor="end" fontSize="10.5" fill="hsl(0 0% 50%)" fontFamily="Inter, sans-serif">${v}</text>
            </g>
          ))}
          {xt.map((i) => (
            <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="10.5" fill="hsl(0 0% 50%)" fontFamily="Inter, sans-serif">{MONTHS[dayLabel(n - 1 - i).getMonth()]} {String(dayLabel(n - 1 - i).getFullYear()).slice(2)}</text>
          ))}
          <g clipPath="url(#cc-reveal)">
            {data.map((c, i) => (
              <rect key={`v${i}`} x={x(i) - cw / 2} width={cw} y={T + PH - (c.v / maxV) * 52} height={(c.v / maxV) * 52} fill="hsl(var(--muted-foreground))" opacity="0.22" />
            ))}
            {mode === 'candle' ? (
              data.map((c, i) => {
                const upc = c.c >= c.o;
                const col = upc ? 'hsl(var(--positive))' : 'hsl(var(--negative))';
                return (
                  <g key={i}>
                    <line x1={x(i)} x2={x(i)} y1={y(c.h)} y2={y(c.l)} stroke={col} strokeWidth="1" />
                    <rect x={x(i) - cw / 2} width={cw} y={y(Math.max(c.o, c.c))} height={Math.max(1, Math.abs(y(c.o) - y(c.c)))} fill={col} />
                  </g>
                );
              })
            ) : (
              <>
                <path d={`${linePath} L${x(n - 1)} ${T + PH} L${x(0)} ${T + PH} Z`} fill="url(#cc-area)" />
                <path d={linePath} fill="none" stroke="hsl(var(--primary))" strokeWidth="1.8" strokeLinejoin="round" />
              </>
            )}
            <path d={maPath} fill="none" stroke="hsl(var(--accent-blue-text))" strokeWidth="1.4" strokeDasharray="5 4" />
          </g>
          {built && (
            <g style={{ opacity: 0, animation: 'as-fade 0.5s ease 1.7s forwards' }}>
              <line x1={x(idx)} x2={x(idx)} y1={T} y2={T + PH} stroke="hsl(var(--muted-foreground))" strokeOpacity="0.55" strokeDasharray="3 3" />
              <line x1={L} x2={W - R} y1={y(cur.c)} y2={y(cur.c)} stroke="hsl(var(--muted-foreground))" strokeOpacity="0.35" strokeDasharray="3 3" />
            </g>
          )}
        </svg>
        {built && (
          <div
            className="pointer-events-none absolute top-2 min-w-[150px] rounded-lg border border-secondary bg-card p-3 text-xs shadow-lg"
            style={{ left: `${pxLeft}%`, transform: flip ? 'translateX(calc(-100% - 12px))' : 'translateX(12px)', transition: hover === null ? 'none' : 'left 60ms linear' }}
          >
            <div className="mb-1.5 text-muted-foreground">{MONTHS[d.getMonth()]} {d.getDate()}, {d.getFullYear()}</div>
            {([['Open', cur.o], ['High', cur.h], ['Low', cur.l], ['Close', cur.c]] as const).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4"><span className="text-muted-foreground">{k}</span><span className="tabular-nums text-foreground">{money(v)}</span></div>
            ))}
            {ma[idx] != null && <div className="mt-1 flex justify-between gap-4"><span style={{ color: 'hsl(var(--accent-blue-text))' }}>WMA 50</span><span className="tabular-nums text-foreground">{money(ma[idx] as number)}</span></div>}
          </div>
        )}
      </div>

      <dl className="mt-1 grid grid-cols-3 gap-y-3 border-t border-border px-4 py-3 text-xs sm:grid-cols-6">
        {([
          ['Open', money(cur.o), ''],
          ['High', money(cur.h), 'text-positive'],
          ['Low', money(cur.l), 'text-negative'],
          ['Close', money(cur.c), ''],
          ['52W range', `${Math.round(lo52)} - ${Math.round(hi52)}`, ''],
          ['Volume', `${cur.v.toFixed(1)}M`, ''],
        ] as const).map(([k, v, cls]) => (
          <div key={k}><dt className="text-dim">{k}</dt><dd className={cn('mt-0.5 font-semibold tabular-nums text-foreground', cls)}>{v}</dd></div>
        ))}
      </dl>
    </div>
  );
}
