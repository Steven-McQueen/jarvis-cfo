// Jarvis CFO: building blocks for the welcome page, taken from the ui-cloner audit of the
// FMP home page (docs/design/ui-cloner/04-final-prompt.md). Structure and feel only.
import { useEffect, useState } from 'react';
import { NVDA_CANDLES } from './sampleData';
import { API_BASE_URL } from '@/config/api';

export const line = 'border-foreground/[0.16]';

export function Label({ children }: { children: React.ReactNode }) {
  return <p className="text-[12px] font-medium uppercase tracking-[2px] text-foreground">{children}</p>;
}

/** Primary and outline buttons: colour-only hover, 150ms, no movement. */
export function Btn({ variant = 'primary', onClick, href, children }: { variant?: 'primary' | 'outline'; onClick?: () => void; href?: string; children: React.ReactNode }) {
  const cls =
    'inline-flex h-10 items-center rounded-lg px-5 text-base font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ' +
    (variant === 'primary'
      ? 'bg-primary text-primary-foreground hover:bg-primary/85'
      : 'border-[0.8px] border-muted-foreground bg-transparent text-foreground hover:bg-foreground/[0.06]');
  return href ? <a href={href} className={cls}>{children}</a> : <button type="button" onClick={onClick} className={cls}>{children}</button>;
}

interface Tick { symbol: string; value: number; changePercent: number }

/** The Tape: live prices from the backend, hidden when none are available. */
export function Tape() {
  const [items, setItems] = useState<Tick[]>([]);
  useEffect(() => {
    let alive = true;
    fetch(`${API_BASE_URL}/api/macro/ticker-all`)
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => { if (alive && Array.isArray(d)) setItems(d.filter((x: Tick) => x && x.value != null).slice(0, 8)); })
      .catch(() => undefined);
    return () => { alive = false; };
  }, []);
  if (items.length === 0) return <div className={`h-11 border-b ${line}`} aria-hidden="true" />;
  const row = [...items, ...items, ...items];
  return (
    <div className={`as-tape h-11 overflow-hidden border-b ${line}`} aria-label="Market prices">
      <div className="as-tape-track flex h-full w-max items-center">
        {row.map((t, i) => {
          const up = t.changePercent >= 0;
          return (
            <span key={`${t.symbol}-${i}`} className="flex items-center gap-2 px-6 text-sm tabular-nums">
              <span className="font-medium">{t.symbol}</span>
              <span className="text-muted-foreground">{t.value.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
              <span className={up ? 'text-positive' : 'text-negative'}>{up ? '▲' : '▼'} {Math.abs(t.changePercent).toFixed(2)}%</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** A small stock report drawn from sample data, shown as the product (labelled as sample). */
export function ProductPreview() {
  const d = NVDA_CANDLES, W = 640, H = 220;
  const lo = Math.min(...d.map((c) => c.c)), hi = Math.max(...d.map((c) => c.c));
  const pts = d.map((c, i) => `${((i / (d.length - 1)) * W).toFixed(1)},${(8 + (1 - (c.c - lo) / (hi - lo)) * (H - 16)).toFixed(1)}`);
  const last = d[d.length - 1].c, first = d[0].c, chg = ((last - first) / first) * 100;
  const facts: [string, string][] = [['Symbol', 'NVDA'], ['Exchange', 'NASDAQ'], ['Sector', 'Technology'], ['Range', `${lo.toFixed(0)} to ${hi.toFixed(0)}`]];
  return (
    <div className={`overflow-hidden rounded-lg border-[0.8px] ${line} bg-background`}>
      <div className={`flex items-end justify-between gap-4 border-b ${line} px-5 py-4`}>
        <div>
          <p className="text-xl font-semibold leading-6">NVIDIA Corporation</p>
          <p className="mt-1 text-xs text-muted-foreground"><span className="rounded bg-muted px-1 py-0.5 font-medium">NVDA</span> NASDAQ</p>
        </div>
        <div className="text-right tabular-nums">
          <p className="text-[22px] font-semibold leading-6">{last.toFixed(2)} <span className="text-xs font-normal text-muted-foreground">USD</span></p>
          <p className={`mt-1 text-xs ${chg >= 0 ? 'text-positive' : 'text-negative'}`}>{chg >= 0 ? '+' : ''}{chg.toFixed(2)}% over the period</p>
        </div>
      </div>
      <div className={`flex gap-6 border-b ${line} px-5 text-sm`}>
        {['Overview', 'Profile', 'Statements', 'Ratios', 'Analysis'].map((t, i) => (
          <span key={t} className={`py-2.5 ${i === 0 ? 'border-b-2 border-primary font-semibold' : 'text-muted-foreground'}`}>{t}</span>
        ))}
      </div>
      <div className="grid gap-px bg-foreground/[0.16] md:grid-cols-[1fr_220px]">
        <div className="bg-background p-5">
          <svg viewBox={`0 0 ${W} ${H}`} className="h-[240px] w-full" preserveAspectRatio="none" role="img" aria-label="Sample price chart">
            <defs>
              <linearGradient id="pv-fill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.28" />
                <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0" />
              </linearGradient>
            </defs>
            <polygon points={`0,${H} ${pts.join(' ')} ${W},${H}`} fill="url(#pv-fill)" />
            <polyline points={pts.join(' ')} fill="none" stroke="hsl(var(--primary))" strokeWidth="1.6" strokeLinejoin="round" />
          </svg>
          <p className="mt-2 text-[11px] text-muted-foreground">Sample data, for illustration.</p>
        </div>
        <dl className="bg-background p-5 text-sm">
          {facts.map(([k, v]) => (
            <div key={k} className={`flex justify-between gap-3 border-b ${line} py-2 last:border-b-0`}>
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="font-medium tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
