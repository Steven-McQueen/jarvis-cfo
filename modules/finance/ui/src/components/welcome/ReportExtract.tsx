import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { NVDA_CANDLES, RANGES } from './sampleData';
import { AnalystConsensus, EarningsComparison, FinancialReports } from './ReportPanels';
import { fmtDate, tradingDay } from './PerformanceChart';

/*
 * ReportExtract: an extract of the stock report the agent builds, on the Welcome page.
 * It is the real shape of the product (Overview, Statements, Ratios, Analysis, Sources),
 * drawn from sample data and labelled as such. The tabs, the range switch and the chart
 * cursor work; the price ticks and "updated" time show the report keeping itself current.
 */

const line = 'border-foreground/[0.16]';
const TABS = ['Overview', 'Statements', 'Ratios', 'Analysis', 'Sources'] as const;
type Tab = (typeof TABS)[number];

const STATS: [string, string][] = [
  ['Market cap', '$3.9T'],
  ['P/E (forward)', '31.2'],
  ['Revenue growth', '+69% y/y'],
  ['Gross margin', '72.4%'],
  ['52-week range', '90 to 182'],
  ['Dividend yield', '0.03%'],
];

const CHANGES: [string, string][] = [
  ['09:41', 'Price and volume refreshed from FMP'],
  ['09:12', 'New 8-K filed on SEC EDGAR; the Risks paragraph was rewritten'],
  ['Yesterday', 'Two analysts raised their targets; the consensus bar moved'],
];

const SOURCES: [string, string, string, string][] = [
  ['1', 'FMP', 'Quarterly income statement, five quarters', 'Refreshed 09:41'],
  ['2', 'SEC EDGAR', 'Form 10-Q, filed this quarter', 'Filed 3 weeks ago'],
  ['3', 'FMP', 'Analyst estimates and price targets', 'Refreshed 09:41'],
  ['4', 'Yahoo Finance', 'Daily prices, 52-week range', 'Refreshed 09:41'],
  ['5', 'FRED', 'Federal funds rate, used in the discount-rate note', 'Refreshed yesterday'],
];

const RATIOS: { label: string; you: number; peer: number; fmt: (v: number) => string; note: string }[] = [
  { label: 'P/E (forward)', you: 31.2, peer: 24.8, fmt: (v) => v.toFixed(1), note: 'Above the sector median' },
  { label: 'EV / EBITDA', you: 26.4, peer: 18.9, fmt: (v) => v.toFixed(1), note: 'Above the sector median' },
  { label: 'Gross margin', you: 72.4, peer: 54.1, fmt: (v) => `${v.toFixed(1)}%`, note: 'Well above the sector median' },
  { label: 'Return on equity', you: 91.9, peer: 18.2, fmt: (v) => `${v.toFixed(1)}%`, note: 'Well above the sector median' },
  { label: 'Debt / equity', you: 0.12, peer: 0.46, fmt: (v) => v.toFixed(2), note: 'Below the sector median' },
];

/** A citation marker inside the agent's prose: points at the Sources tab. */
function Cite({ n, onOpen }: { n: number; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Source ${n}`}
      className="mx-0.5 inline-flex h-[17px] min-w-[17px] -translate-y-[3px] items-center justify-center rounded border-[0.8px] border-foreground/[0.2] px-1 text-[10px] font-medium tabular-nums text-muted-foreground transition-colors hover:bg-foreground/[0.08] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {n}
    </button>
  );
}

/** Price chart with a range switch and a cursor that reads the date and close. */
function PriceChart() {
  const [ri, setRi] = useState(3);
  const [hover, setHover] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const W = 640, H = 240, T = 10, B = 10;
  const range = RANGES[ri];

  const { closes, pts, lo, hi } = useMemo(() => {
    const closes = NVDA_CANDLES.slice(-range.n).map((c) => c.c);
    const lo = Math.min(...closes), hi = Math.max(...closes);
    const x = (i: number) => (i / (closes.length - 1)) * W;
    const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
    return { closes, lo, hi, pts: closes.map((v, i) => [x(i), y(v)] as const) };
  }, [range]);

  const path = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const chg = (closes[closes.length - 1] / closes[0] - 1) * 100;
  const at = hover ?? closes.length - 1;

  const move = (e: React.PointerEvent) => {
    const r = svgRef.current?.getBoundingClientRect();
    if (!r) return;
    const f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    setHover(Math.round(f * (closes.length - 1)));
  };

  return (
    <div className="bg-background p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-[12.5px] tabular-nums text-muted-foreground">
          <span className="font-medium text-foreground">{closes[at].toFixed(2)}</span>
          <span className="mx-2 text-dim">{fmtDate(tradingDay(closes.length - 1 - at))}</span>
          <span className={chg >= 0 ? 'text-positive' : 'text-negative'}>{chg >= 0 ? '+' : ''}{chg.toFixed(1)}% over {range.key}</span>
        </p>
        <div role="group" aria-label="Chart range" className="flex gap-0.5 rounded-lg bg-muted/60 p-0.5 text-[11px] font-medium">
          {RANGES.map((r, i) => (
            <button
              key={r.key}
              type="button"
              aria-pressed={i === ri}
              onClick={() => { setRi(i); setHover(null); }}
              className={cn('rounded-md px-2.5 py-1 transition-colors', i === ri ? 'bg-card text-foreground shadow-sm' : 'text-dim hover:text-foreground')}
            >
              {r.key}
            </button>
          ))}
        </div>
      </div>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="h-[220px] w-full touch-pan-y"
        preserveAspectRatio="none"
        role="img"
        aria-label="Sample price chart"
        onPointerMove={move}
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="rx-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="hsl(var(--foreground))" stopOpacity="0.22" />
            <stop offset="100%" stopColor="hsl(var(--foreground))" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={`0,${H} ${path} ${W},${H}`} fill="url(#rx-fill)" />
        <polyline points={path} fill="none" stroke="hsl(var(--foreground))" strokeWidth="1.6" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        {hover !== null && (
          <line x1={pts[at][0]} x2={pts[at][0]} y1={0} y2={H} stroke="hsl(var(--foreground))" strokeOpacity="0.35" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
        )}
      </svg>
      <p className="mt-2 flex justify-between text-[11px] text-muted-foreground">
        <span>Sample data, for illustration.</span>
        <span className="tabular-nums">Low {lo.toFixed(0)} / High {hi.toFixed(0)}</span>
      </p>
    </div>
  );
}

function Overview({ goSources }: { goSources: () => void }) {
  return (
    <div>
      <div className="grid gap-px bg-foreground/[0.16] md:grid-cols-[1fr_240px]">
        <PriceChart />
        <dl className="bg-background p-5 text-sm">
          {STATS.map(([k, v]) => (
            <div key={k} className={`flex justify-between gap-3 border-b ${line} py-2 last:border-b-0`}>
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="font-medium tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className={`grid gap-px border-t ${line} bg-foreground/[0.16] md:grid-cols-[1fr_340px]`}>
        <div className="bg-background p-5">
          <p className="text-[11px] font-medium uppercase tracking-[1.6px] text-dim">Agent summary</p>
          <p className="mt-3 max-w-[62ch] text-[14.5px] leading-[1.65] text-foreground">
            Revenue grew 69% year on year to $44.1B <Cite n={1} onOpen={goSources} />, and gross margin held above 72% even as the product mix shifted.
            The 10-Q <Cite n={2} onOpen={goSources} /> names supply of the latest accelerators as the main constraint. Analysts are 88% Buy with a mean target 14% above
            the price <Cite n={3} onOpen={goSources} />, but the shares trade at 31 times forward earnings, well above the sector median <Cite n={4} onOpen={goSources} />.
          </p>
          <p className="mt-3 text-[13px] text-muted-foreground">Built by a model running on your computer. Every figure above links to the source it came from.</p>
        </div>
        <div className="bg-background p-5">
          <p className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[1.6px] text-dim">
            <i aria-hidden="true" className="live-dot h-1.5 w-1.5 rounded-full bg-positive" />
            Since you last opened this
          </p>
          <ul className="mt-3 space-y-3">
            {CHANGES.map(([when, what]) => (
              <li key={what} className="grid grid-cols-[68px_1fr] gap-3 text-[13px] leading-snug">
                <span className="tabular-nums text-dim">{when}</span>
                <span className="text-muted-foreground">{what}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function Ratios() {
  return (
    <div className="bg-background p-5">
      <div className="mb-4 flex items-center gap-4 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5"><i className="h-2 w-5 rounded-full bg-foreground/75" />NVDA</span>
        <span className="flex items-center gap-1.5"><i className="h-2 w-5 rounded-full bg-muted-foreground/40" />Sector median</span>
      </div>
      <div className="space-y-5">
        {RATIOS.map((r, i) => {
          const max = Math.max(r.you, r.peer);
          return (
            <div key={r.label}>
              <div className="mb-1.5 flex items-baseline justify-between text-[13px]">
                <span className="font-medium text-foreground">{r.label}</span>
                <span className="text-[12px] text-muted-foreground">{r.note}</span>
              </div>
              {[
                [r.you, 'hsl(var(--foreground) / 0.75)'],
                [r.peer, 'hsl(var(--muted-foreground) / 0.4)'],
              ].map(([v, col], k) => (
                <div key={k} className="mb-1 flex items-center gap-3">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <div className="as-grow h-full" style={{ width: `${((v as number) / max) * 100}%`, background: col as string, ['--delay' as string]: `${0.1 + i * 0.08 + k * 0.06}s` }} />
                  </div>
                  <span className="w-14 text-right text-[12px] tabular-nums text-foreground">{r.fmt(v as number)}</span>
                </div>
              ))}
            </div>
          );
        })}
      </div>
      <p className="mt-5 text-[11px] text-muted-foreground">Sample data, for illustration.</p>
    </div>
  );
}

function Analysis() {
  return (
    <div className="grid gap-px bg-foreground/[0.16] lg:grid-cols-[320px_1fr]">
      <div className="bg-background">
        <p className="px-4 pt-4 text-[11px] font-medium uppercase tracking-[1.6px] text-dim">Analyst consensus</p>
        <AnalystConsensus />
        <div className={`border-t ${line} p-5`}>
          <p className="text-[11px] font-medium uppercase tracking-[1.6px] text-dim">Risks the agent flagged</p>
          <ul className="mt-3 space-y-2 text-[13px] leading-snug text-muted-foreground">
            <li>Supply of the latest accelerators limits shipments next quarter.</li>
            <li>Export rules may close part of the China market.</li>
            <li>A few cloud customers account for most of the growth.</li>
          </ul>
        </div>
      </div>
      <div className="bg-background">
        <p className="px-4 pt-4 text-[11px] font-medium uppercase tracking-[1.6px] text-dim">Earnings against expectations</p>
        <EarningsComparison />
      </div>
    </div>
  );
}

function Sources() {
  return (
    <div className="bg-background p-5">
      <p className="max-w-[62ch] text-[13.5px] leading-relaxed text-muted-foreground">
        Every number in the report keeps a pointer to where it came from, so you can check it. The agent reads these sources; it does not trade or place orders.
      </p>
      <table className="mt-4 w-full text-[13px]">
        <tbody>
          {SOURCES.map(([n, who, what, when]) => (
            <tr key={n} className={`border-t ${line}`}>
              <td className="w-8 py-2.5 tabular-nums text-dim">{n}</td>
              <td className="w-36 py-2.5 font-medium text-foreground">{who}</td>
              <td className="py-2.5 text-muted-foreground">{what}</td>
              <td className="hidden py-2.5 text-right tabular-nums text-dim sm:table-cell">{when}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Price that ticks a little while the page is open, and how long ago it was refreshed. */
function useLivePrice(base: number) {
  const [price, setPrice] = useState(base);
  const [age, setAge] = useState(0);
  useEffect(() => {
    if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let s = 11;
    const id = window.setInterval(() => {
      s = (s * 1103515245 + 12345) % 2147483648;
      const step = ((s / 2147483648) - 0.5) * 0.18;
      setPrice((p) => Math.min(base + 0.6, Math.max(base - 0.6, +(p + step).toFixed(2))));
      setAge(0);
    }, 2600);
    const clock = window.setInterval(() => setAge((a) => a + 1), 1000);
    return () => { window.clearInterval(id); window.clearInterval(clock); };
  }, [base]);
  return { price, age };
}

/** The Welcome page's product extract: a working, tabbed stock report on sample data. */
export function ReportExtract() {
  const [tab, setTab] = useState<Tab>('Overview');
  const closes = NVDA_CANDLES.map((c) => c.c);
  const base = +closes[closes.length - 1].toFixed(2);
  const first = closes[0];
  const { price, age } = useLivePrice(base);
  const chg = (price / first - 1) * 100;

  const onKey = (e: React.KeyboardEvent) => {
    const i = TABS.indexOf(tab);
    if (e.key === 'ArrowRight') setTab(TABS[(i + 1) % TABS.length]);
    else if (e.key === 'ArrowLeft') setTab(TABS[(i + TABS.length - 1) % TABS.length]);
    else return;
    e.preventDefault();
  };

  return (
    <div className={`overflow-hidden rounded-lg border-[0.8px] ${line} bg-background`}>
      <div className={`flex items-end justify-between gap-4 border-b ${line} px-5 py-4`}>
        <div>
          <p className="text-xl font-semibold leading-6">NVIDIA Corporation</p>
          <p className="mt-1 text-xs text-muted-foreground"><span className="rounded bg-muted px-1 py-0.5 font-medium">NVDA</span> NASDAQ</p>
        </div>
        <div className="text-right tabular-nums">
          <p className="text-[22px] font-semibold leading-6">{price.toFixed(2)} <span className="text-xs font-normal text-muted-foreground">USD</span></p>
          <p className="mt-1 flex items-center justify-end gap-2 text-xs">
            <span className={chg >= 0 ? 'text-positive' : 'text-negative'}>{chg >= 0 ? '+' : ''}{chg.toFixed(2)}% over the year</span>
            <span className="hidden items-center gap-1.5 text-dim sm:inline-flex">
              <i aria-hidden="true" className="live-dot h-1.5 w-1.5 rounded-full bg-positive" />
              Updated {age}s ago
            </span>
          </p>
        </div>
      </div>
      <div role="tablist" aria-label="Report sections" onKeyDown={onKey} className={`flex gap-6 overflow-x-auto border-b ${line} px-5 text-sm`}>
        {TABS.map((t) => (
          <button
            key={t}
            id={`rx-tab-${t}`}
            role="tab"
            type="button"
            aria-selected={tab === t}
            aria-controls="rx-panel"
            tabIndex={tab === t ? 0 : -1}
            onClick={() => setTab(t)}
            className={cn(
              'whitespace-nowrap border-b-2 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              tab === t ? 'border-primary font-semibold text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {t}
          </button>
        ))}
      </div>
      <div id="rx-panel" role="tabpanel" aria-labelledby={`rx-tab-${tab}`} className="min-h-[560px]">
        {tab === 'Overview' && <Overview goSources={() => setTab('Sources')} />}
        {tab === 'Statements' && <FinancialReports />}
        {tab === 'Ratios' && <Ratios />}
        {tab === 'Analysis' && <Analysis />}
        {tab === 'Sources' && <Sources />}
      </div>
    </div>
  );
}
