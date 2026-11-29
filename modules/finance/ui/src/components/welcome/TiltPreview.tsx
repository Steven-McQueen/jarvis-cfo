import { useRef } from 'react';
import { Check } from 'lucide-react';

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
        style={{ boxShadow: '0 40px 90px -30px hsl(var(--primary) / 0.25), 0 20px 50px -20px rgb(0 0 0 / 0.6)' }}
      >
        <div className="flex items-center gap-2 border-b border-border px-4 py-2.5 text-[11px] text-dim">
          <span className="font-semibold text-foreground">Workspace</span> / NVDA vs AMD
          <span className="ml-auto flex gap-1"><i className="h-1.5 w-1.5 rounded-full bg-border" /><i className="h-1.5 w-1.5 rounded-full bg-border" /><i className="h-1.5 w-1.5 rounded-full bg-border" /></span>
        </div>
        <div className="p-4">
          <div className="flex items-end justify-between">
            <div>
              <div className="text-[11px] text-muted-foreground">NVDA, 1Y</div>
              <div className="text-2xl font-semibold tabular-nums text-foreground">+112.0%</div>
            </div>
            <div className="text-right text-[11px] text-muted-foreground">AMD <span className="ml-1 text-foreground">+38.0%</span></div>
          </div>
          <svg viewBox="0 0 320 120" className="mt-3 h-auto w-full" aria-hidden="true">
            <defs><linearGradient id="tp-a" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="hsl(var(--primary))" stopOpacity="0.25" /><stop offset="1" stopColor="hsl(var(--primary))" stopOpacity="0" /></linearGradient></defs>
            {[30, 60, 90].map((y) => <line key={y} x1="0" x2="320" y1={y} y2={y} stroke="hsl(var(--border))" strokeDasharray="3 3" />)}
            <path d="M0 100 C40 96 60 84 90 86 S140 70 170 62 S230 40 260 30 S300 14 320 10 V120 H0 Z" fill="url(#tp-a)" className="as-fade" style={{ ['--delay' as string]: '1.4s' }} />
            <path d="M0 104 C40 102 70 96 100 98 S150 88 180 84 S240 76 270 66 S305 58 320 54" fill="none" stroke="hsl(var(--accent-cyan-text))" strokeWidth="1.4" opacity="0.8" pathLength={100} className="as-draw" style={{ ['--len' as string]: 100, ['--dur' as string]: '2s', ['--delay' as string]: '1s' }} />
            <path d="M0 100 C40 96 60 84 90 86 S140 70 170 62 S230 40 260 30 S300 14 320 10" fill="none" stroke="hsl(var(--primary))" strokeWidth="2" strokeLinecap="round" pathLength={100} className="as-draw" style={{ ['--len' as string]: 100, ['--dur' as string]: '2s', ['--delay' as string]: '0.9s' }} />
            <circle cx="320" cy="10" r="3.5" fill="hsl(var(--primary))" /><circle cx="320" cy="10" r="3.5" fill="none" stroke="hsl(var(--primary))" className="as-ring" />
          </svg>
          <ul className="mt-3 space-y-1 font-mono text-[10.5px] text-muted-foreground">
            {['get_prices  NVDA, AMD', 'get_earnings  actual vs estimate', 'compute_risk  drawdown'].map((t) => (
              <li key={t} className="flex items-center gap-2"><Check className="h-3 w-3 text-primary" />{t}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
