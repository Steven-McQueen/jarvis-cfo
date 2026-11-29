import { useRef } from 'react';
import { Check } from 'lucide-react';
import { NVDA_CANDLES, wma } from './sampleData';

const W = 320, H = 140;
const data = NVDA_CANDLES;
const ma = wma(data.map((c) => c.c), 50);
const last = data[data.length - 1];
const lo = Math.min(...data.map((c) => c.l)) - 4, hi = Math.max(...data.map((c) => c.h)) + 4;
const maxV = Math.max(...data.map((c) => c.v));
const cw = Math.max(0.9, (W / data.length) * 0.62);
const x = (i: number) => ((i + 0.5) / data.length) * W;
const y = (v: number) => 4 + (1 - (v - lo) / (hi - lo)) * (H - 36);
const maPath = ma.map((v, i) => (v == null ? null : `${x(i).toFixed(1)} ${y(v).toFixed(1)}`)).filter(Boolean).map((p, i) => `${i ? 'L' : 'M'}${p}`).join(' ');

/** A floating Workspace panel that tilts toward the cursor (depth, not decoration: it previews the product). */
export function TiltPreview() {
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: React.PointerEvent) => {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(1100px) rotateY(${-11 + px * 10}deg) rotateX(${5 - py * 8}deg)`;
  };
  const leave = () => { if (ref.current) ref.current.style.transform = ''; };
  return (
    <div className="as-rise hidden lg:block" style={{ ['--delay' as string]: '0.5s' }} onPointerMove={move} onPointerLeave={leave}>
      <div
        ref={ref}
        className="as-tilt overflow-hidden rounded-xl border border-border bg-card/90 shadow-2xl backdrop-blur"
        style={{ boxShadow: '0 40px 90px -30px rgb(0 0 0 / 0.7), 0 20px 50px -20px rgb(0 0 0 / 0.6)' }}
      >
        <div className="flex items-center gap-2 border-b border-border px-4 py-2.5 text-[11px] text-dim">
          <span className="font-semibold text-foreground">Workspace</span> / NVDA vs AMD
          <span className="ml-auto flex gap-1"><i className="h-1.5 w-1.5 rounded-full bg-border" /><i className="h-1.5 w-1.5 rounded-full bg-border" /><i className="h-1.5 w-1.5 rounded-full bg-border" /></span>
        </div>
        <div className="p-4">
          <div className="flex items-end justify-between">
            <div>
              <div className="text-[11px] text-muted-foreground"><span className="font-semibold text-foreground">NVDA</span> NVIDIA Corporation</div>
              <div className="flex items-baseline gap-2"><span className="text-2xl font-semibold tabular-nums text-foreground">${last.c.toFixed(2)}</span><span className="text-xs font-medium tabular-nums text-positive">+{(((last.c / data[0].c) - 1) * 100).toFixed(2)}% 1Y</span></div>
            </div>
            <span className="rounded-md border border-border px-2 py-0.5 text-[10px] text-muted-foreground">WMA 50</span>
          </div>
          <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 h-auto w-full" aria-hidden="true">
            <defs><clipPath id="tp-reveal"><rect x="0" y="0" height={H} width="0" className="as-reveal-w" /></clipPath></defs>
            {[0.25, 0.5, 0.75].map((f) => <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke="hsl(var(--border))" strokeDasharray="3 3" />)}
            <g clipPath="url(#tp-reveal)">
              {data.map((c, i) => (
                <rect key={`v${i}`} x={x(i) - cw / 2} width={cw} y={H - (c.v / maxV) * 26} height={(c.v / maxV) * 26} fill="hsl(var(--muted-foreground))" opacity="0.22" />
              ))}
              {data.map((c, i) => {
                const col = c.c >= c.o ? 'hsl(var(--positive) / 0.78)' : 'hsl(var(--negative) / 0.78)';
                return (
                  <g key={i}>
                    <line x1={x(i)} x2={x(i)} y1={y(c.h)} y2={y(c.l)} stroke={col} strokeWidth="0.9" />
                    <rect x={x(i) - cw / 2} width={cw} y={y(Math.max(c.o, c.c))} height={Math.max(0.8, Math.abs(y(c.o) - y(c.c)))} fill={col} />
                  </g>
                );
              })}
              <path d={maPath} fill="none" stroke="hsl(var(--foreground) / 0.6)" strokeWidth="1.3" strokeDasharray="4 3" />
            </g>
          </svg>
          <ul className="mt-3 space-y-1 font-mono text-[10.5px] text-muted-foreground">
            {['get_prices  NVDA, AMD  1y', 'get_earnings  actual vs estimate', 'compute_risk  drawdown'].map((t) => (
              <li key={t} className="flex items-center gap-2"><Check className="h-3 w-3 text-muted-foreground" />{t}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
