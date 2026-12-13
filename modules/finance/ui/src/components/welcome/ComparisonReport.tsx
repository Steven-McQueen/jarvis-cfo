import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowUp, Check, ChevronDown, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { StockChart } from '@/components/charts/StockChart';
import { STOCK_FIELDS, formatValue } from '@/workspace/generated';
import { useInView } from '@/hooks/useInView';
import { AnalystConsensus, EarningsComparison, FinancialReports } from './ReportPanels';
import { CompareTable } from './CompareTable';
import { NewsCard } from './NewsCard';
import { NVDA_VS_AMD } from './sampleBars';
import { AMD_CANDLES, NVDA_CANDLES, stats } from './sampleData';

/*
 * ComparisonReport: the Welcome page's product extract.
 *
 * It shows what the research agent does in the Workspace, as the Workspace looks:
 * a report page (serif title, sections of modules, a "Research agent" rail with the
 * plan and the section list, the composer with its mode and model pickers). The price
 * chart is the app's own StockChart module in sample mode; the metric tiles, tables
 * and charts use the Workspace's generated-module styling. All figures are sample data.
 *
 * How the agent produces this in the app (and what this demo replays):
 *   1. Read the question and decide the shape: two tickers, one year, a risk angle.
 *   2. Call the data tools (prices, fundamentals, earnings, filings, news).
 *   3. Compute the derived figures (return, volatility, drawdown) with a tool, not in prose.
 *   4. Lay the report out in reading order: verdict, performance, key metrics, growth,
 *      valuation, risk, earnings, consensus, statements, news, sources.
 *   5. Check each figure against the tool result that produced it and attach the source.
 *   6. Leave every module bound to its tool call, so the page refreshes itself.
 */

const PROMPT = 'Compare NVDA and AMD over the last year and show me the risk';

const PLAN: [string, string][] = [
  ['Read the question', 'Two stocks, one year, a risk angle'],
  ['Collect prices and fundamentals', 'get_prices, get_fundamentals'],
  ['Collect earnings, filings and news', 'get_earnings, get_filings, get_news'],
  ['Compute return, volatility and drawdown', 'compute_risk'],
  ['Lay out the report', 'Summary, charts, tables, news'],
  ['Check every figure and attach sources', 'Modules stay bound to their tools'],
];

const MODELS: [string, string][] = [
  ['Local model', 'Ollama, on this computer'],
  ['Claude', 'your API key or plan'],
  ['ChatGPT', 'your API key or plan'],
  ['Gemini', 'your API key'],
  ['DeepSeek', 'your API key'],
  ['Kimi', 'your API key'],
];

const SOURCES: [string, string, string][] = [
  ['1', 'FMP', 'Daily prices and quotes'],
  ['2', 'FMP', 'Quarterly income statements and ratios'],
  ['3', 'SEC EDGAR', 'Form 10-Q, latest quarter'],
  ['4', 'FMP', 'Analyst estimates, earnings history'],
  ['5', 'Yahoo Finance', 'News and sentiment, last 7 days'],
];

const NVDA_COLOR = 'hsl(var(--foreground))'; // series colours: foreground and muted-foreground tokens (index.css)
const AMD_COLOR = 'hsl(var(--muted-foreground))';
const SECTOR_COLOR = 'hsl(var(--muted-foreground) / 0.4)';

const LOGO = (t: string) => `https://images.financialmodelingprep.com/symbol/${t}.png`;

/** A company logo as the stock detail header shows it, with the ticker as the fallback. */
function Logo({ ticker, size = 'h-11 w-11' }: { ticker: string; size?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return <span className={cn('flex shrink-0 items-center justify-center rounded-xl bg-muted text-xs font-semibold text-muted-foreground', size)}>{ticker.slice(0, 2)}</span>;
  }
  return <img src={LOGO(ticker)} alt={`${ticker} logo`} onError={() => setFailed(true)} className={cn('shrink-0 rounded-xl bg-white object-contain p-1.5', size)} />;
}

const Cite = ({ n }: { n: number }) => <sup className="ml-0.5 cursor-default text-[10px] font-medium text-[var(--chat-faint)]">[{n}]</sup>;
const B = ({ children }: { children: ReactNode }) => <strong className="font-semibold text-[var(--chat-text)]">{children}</strong>;

/** One module on the report page: serif title above a card, as in the Workspace. */
function Module({ title, source, children, className, bare = false }: { title: string; source?: string; children: ReactNode; className?: string; bare?: boolean }) {
  return (
    <section className={cn('min-w-0', className)}>
      <header className="mb-2 flex h-7 items-center gap-2 px-1">
        <h2 className="min-w-0 truncate text-[1rem] font-medium text-[var(--chat-text)]" style={{ fontFamily: 'var(--font-serif)' }}>{title}</h2>
        {source && <span className="ml-auto shrink-0 text-[0.7rem] text-[var(--chat-faint)]">{source}</span>}
      </header>
      <div className={cn('min-w-0 overflow-hidden rounded-xl', !bare && 'border border-[var(--chat-border)] bg-[var(--chat-surface)]')}>{children}</div>
    </section>
  );
}

interface Series { name: string; color: string; values: number[]; dash?: boolean }

/** A small chart in the generated-module style (chat tokens, no legend frame). */
function MiniChart({ kind, cats, series, fmt, caption }: { kind: 'bar' | 'line'; cats: string[]; series: Series[]; fmt: (v: number) => string; caption: string }) {
  const rows = cats.map((c, i) => ({ x: c, ...Object.fromEntries(series.map((s) => [s.name, s.values[i]])) }));
  const axis = { tick: { fill: 'var(--chat-faint)', fontSize: 11 }, tickLine: false, axisLine: false } as const;
  const common = (
    <>
      <CartesianGrid stroke="var(--chat-border)" vertical={false} />
      <XAxis dataKey="x" {...axis} minTickGap={12} />
      <YAxis {...axis} width={44} domain={kind === 'line' ? ['auto', 'auto'] : [0, 'auto']} tickFormatter={fmt} />
      <Tooltip
        cursor={kind === 'bar' ? { fill: 'var(--chat-border)' } : undefined}
        contentStyle={{ background: 'var(--chat-surface-up)', border: '1px solid var(--chat-border)', borderRadius: 10, fontSize: 12 }}
        labelStyle={{ color: 'var(--chat-muted)' }}
        formatter={(v: number) => fmt(v)}
      />
      <Legend wrapperStyle={{ fontSize: 11, color: 'var(--chat-muted)' }} />
    </>
  );
  return (
    <div className="px-4 pb-3 pt-3">
      <p className="mb-2 text-[0.75rem] text-[var(--chat-muted)]">{caption}</p>
      <div className="h-[200px]">
        <ResponsiveContainer width="100%" height="100%">
          {kind === 'bar' ? (
            <BarChart data={rows} margin={{ top: 4, right: 8, bottom: 0, left: 0 }} barGap={3}>
              {common}
              {series.map((s) => <Bar key={s.name} dataKey={s.name} fill={s.color} radius={[3, 3, 0, 0]} isAnimationActive={false} maxBarSize={26} />)}
            </BarChart>
          ) : (
            <LineChart data={rows} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
              {common}
              {series.map((s) => <Line key={s.name} type="monotone" dataKey={s.name} stroke={s.color} strokeWidth={1.75} strokeDasharray={s.dash ? '4 4' : undefined} dot={{ r: 2.5 }} isAnimationActive={false} />)}
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

const QUARTERS = ["Q3 '25", "Q4 '25", "Q1 '26", "Q2 '26", "Q3 '26E"];

const FUNDAMENTALS: Record<'NVDA' | 'AMD', Record<string, number>> = {
  NVDA: { marketCap: 3.6e12, peRatio: 34.2, beta: 1.7, dividendYield: 0.03, grossMargin: 73.0, netProfitMargin: 55.8, roe: 91.9, debtToEquity: 0.4 },
  AMD: { marketCap: 2.6e11, peRatio: 28.9, beta: 1.9, dividendYield: 0, grossMargin: 53.4, netProfitMargin: 11.2, roe: 4.1, debtToEquity: 0.1 },
};
const TILE_FIELDS = ['marketCap', 'peRatio', 'beta', 'dividendYield', 'grossMargin', 'netProfitMargin', 'roe', 'debtToEquity'];

const nm = { NVDA: 'NVIDIA Corporation', AMD: 'Advanced Micro Devices' } as const;

/** Entry bar for each stock, the same arrangement as the stock detail header (logo, name, ticker and exchange, price). */
function EntryBar({ ticker, price, ret }: { ticker: 'NVDA' | 'AMD'; price: number; ret: number }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <Logo ticker={ticker} size="h-12 w-12" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[1.05rem] font-semibold leading-tight text-[var(--chat-text)]">{nm[ticker]}</p>
        <p className="mt-0.5 text-[0.75rem] text-[var(--chat-faint)]"><span className="font-medium text-[var(--chat-muted)]">{ticker}</span> · NASDAQ · United States</p>
      </div>
      <div className="text-right tabular-nums">
        <p className="text-[1.15rem] font-semibold leading-tight text-[var(--chat-text)]">{price.toFixed(2)} <span className="text-[0.7rem] font-normal text-[var(--chat-faint)]">USD</span></p>
        <p className={cn('mt-0.5 text-[0.75rem]', ret >= 0 ? 'text-positive' : 'text-negative')}>{ret >= 0 ? '+' : ''}{(ret * 100).toFixed(1)}% over 1Y</p>
      </div>
    </div>
  );
}

function MetricTiles({ ticker }: { ticker: 'NVDA' | 'AMD' }) {
  const d = FUNDAMENTALS[ticker];
  return (
    <div className="px-4 pb-3 pt-3">
      <div className="mb-3 flex items-center gap-2"><Logo ticker={ticker} size="h-6 w-6" /><span className="text-[0.8rem] font-medium text-[var(--chat-text)]">{ticker}</span></div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
        {TILE_FIELDS.map((f) => (
          <div key={f} className="min-w-0">
            <p className="text-[0.75rem] text-[var(--chat-faint)]">{STOCK_FIELDS[f].label}</p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-[var(--chat-text)]">{formatValue(d[f], STOCK_FIELDS[f].format)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function ValuationTable() {
  const rows: [string, string, string, string][] = [
    ['P/E (forward)', '34.2', '28.9', '24.8'],
    ['EV / EBITDA', '26.4', '21.7', '18.9'],
    ['Price / sales', '19.8', '8.2', '5.3'],
    ['PEG', '1.1', '1.6', '1.9'],
    ['Free cash flow yield', '2.1%', '1.8%', '3.0%'],
  ];
  return (
    <div className="overflow-x-auto px-4 pb-3 pt-2">
      <table className="w-full text-[0.8125rem]">
        <thead>
          <tr className="text-[0.7rem] text-[var(--chat-faint)]">
            <th className="py-2 pr-3 text-left font-medium">Measure</th>
            {['NVDA', 'AMD', 'Sector median'].map((h) => <th key={h} className="whitespace-nowrap py-2 pl-3 text-right font-medium">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map(([k, a, b, c]) => (
            <tr key={k} className="border-t border-[var(--chat-border)]">
              <td className="py-2 pr-3 text-left font-medium text-[var(--chat-text)]">{k}</td>
              <td className="py-2 pl-3 text-right tabular-nums text-[var(--chat-text)]">{a}</td>
              <td className="py-2 pl-3 text-right tabular-nums text-[var(--chat-muted)]">{b}</td>
              <td className="py-2 pl-3 text-right tabular-nums text-[var(--chat-faint)]">{c}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Model picker in the composer: the choice is shown on the report and says whether data leaves the computer. */
function ModelMenu({ value, onChange }: { value: number; onChange: (i: number) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex items-center gap-1.5 rounded-full border border-[var(--chat-border)] px-2.5 py-1 text-[0.72rem] text-[var(--chat-muted)] transition-colors hover:border-[var(--chat-border-h)] hover:text-[var(--chat-text)]">
        <span className="text-[var(--chat-faint)]">MODEL</span>
        {MODELS[value][0]}
        <ChevronDown className="h-3 w-3" aria-hidden="true" />
      </button>
      {open && (
        <ul role="listbox" aria-label="Model" className="absolute bottom-full left-0 z-30 mb-2 w-72 overflow-hidden rounded-xl border border-[var(--chat-border-h)] bg-[var(--chat-surface-up)] p-1 shadow-lg">
          {MODELS.map(([name, note], i) => (
            <li key={name} role="option" aria-selected={i === value}>
              <button type="button" onClick={() => { onChange(i); setOpen(false); }} className="flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-[0.8rem] transition-colors hover:bg-foreground/[0.06]">
                <span className="flex items-center gap-2.5">
                  <span className={cn('grid h-3.5 w-3.5 place-items-center rounded-full border', i === value ? 'border-foreground' : 'border-foreground/30')}>{i === value && <span className="h-1.5 w-1.5 rounded-full bg-foreground" />}</span>
                  <span className={i === value ? 'text-[var(--chat-text)]' : 'text-[var(--chat-muted)]'}>{name}</span>
                </span>
                <span className="whitespace-nowrap text-[0.7rem] text-[var(--chat-faint)]">{note}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** The Workspace report for "NVDA vs AMD", built live in front of the visitor. */
export function ComparisonReport() {
  const [wrap, seen] = useInView<HTMLDivElement>(0.15);
  const [step, setStep] = useState(0); // plan steps completed
  const [shown, setShown] = useState(0); // sections on the page
  const [run, setRun] = useState(0);
  const [model, setModel] = useState(0);
  const [chip, setChip] = useState<string | null>(null);
  const docRef = useRef<HTMLDivElement>(null);
  const userScrolled = useRef(false);
  const sectionEls = useRef<Record<number, HTMLElement | null>>({});

  const sa = useMemo(() => stats(NVDA_CANDLES.slice(-252).map((c) => c.c)), []);
  const sb = useMemo(() => stats(AMD_CANDLES.slice(-252).map((c) => c.c)), []);
  const pa = NVDA_CANDLES[NVDA_CANDLES.length - 1].c;
  const pb = AMD_CANDLES[AMD_CANDLES.length - 1].c;
  const pct = (v: number) => `${v >= 0 ? '+' : ''}${(v * 100).toFixed(1)}%`;

  const sections: { title: string; node: ReactNode }[] = useMemo(
    () => [
      {
        title: 'Overview',
        node: (
          <Module title="Overview" source="price feed">
            <div className="divide-y divide-[var(--chat-border)]">
              <EntryBar ticker="NVDA" price={pa} ret={sa.ret} />
              <EntryBar ticker="AMD" price={pb} ret={sb.ret} />
            </div>
          </Module>
        ),
      },
      {
        title: 'Summary',
        node: (
          <Module title="Summary" source="written by the agent">
            <div className="space-y-3 px-4 py-4 text-[14px] leading-[1.7] text-[var(--chat-muted)]">
              <p>
                <B>NVDA was the stronger stock and the riskier one.</B> It returned <B>{pct(sa.ret)}</B> over the year against <B>{pct(sb.ret)}</B> for AMD<Cite n={1} />, but it also fell further from its peak ({pct(sa.dd)} against {pct(sb.dd)}) and swung more day to day, with annualised volatility of {(sa.vol * 100).toFixed(0)}% against {(sb.vol * 100).toFixed(0)}%.
              </p>
              <p>
                The premium is backed by the business. Revenue grew <B>62%</B> against <B>24%</B> and the operating margin is <B>60.5%</B> against <B>22.1%</B><Cite n={2} />, so NVDA's 34x forward earnings are cheaper per unit of growth than AMD's 29x (PEG 1.1 against 1.6). The Street leans further toward Buy on NVDA, 88% against 71%<Cite n={4} />.
              </p>
              <p className="text-[0.75rem] text-[var(--chat-faint)]">Sample figures. In the app each number comes from a tool call and links to its source.</p>
            </div>
          </Module>
        ),
      },
      {
        title: 'Performance',
        node: (
          <Module title="Performance, rebased to 0%" source="price feed" bare>
            <StockChart symbol="NVDA" companyName="NVIDIA Corporation" sample={NVDA_VS_AMD} />
            <p className="mt-2 px-1 text-[0.72rem] text-[var(--chat-faint)]">Both stocks start at 0% on the first day of the range. Change the range, or hover for any day.</p>
          </Module>
        ),
      },
      {
        title: 'Key metrics',
        node: (
          <Module title="Key metrics" source="fundamentals">
            <div className="divide-y divide-[var(--chat-border)]">
              <MetricTiles ticker="NVDA" />
              <MetricTiles ticker="AMD" />
            </div>
          </Module>
        ),
      },
      {
        title: 'Growth and profitability',
        node: (
          <div className="grid gap-4 md:grid-cols-2">
            <Module title="Revenue growth" source="income statement">
              <MiniChart kind="bar" cats={QUARTERS} fmt={(v) => `${v.toFixed(0)}%`} caption="Year on year, by quarter. The last column is the consensus estimate." series={[{ name: 'NVDA', color: NVDA_COLOR, values: [94, 78, 69, 62, 58] }, { name: 'AMD', color: AMD_COLOR, values: [17, 22, 24, 24, 22] }]} />
            </Module>
            <Module title="Operating margin" source="income statement">
              <MiniChart kind="line" cats={QUARTERS} fmt={(v) => `${v.toFixed(0)}%`} caption="Share of revenue left after operating costs." series={[{ name: 'NVDA', color: NVDA_COLOR, values: [62.1, 62.4, 61.7, 60.5, 60.0] }, { name: 'AMD', color: AMD_COLOR, values: [21.0, 21.5, 22.0, 22.1, 22.4], dash: true }]} />
            </Module>
          </div>
        ),
      },
      {
        title: 'Valuation and risk',
        node: (
          <div className="grid gap-4 md:grid-cols-2">
            <Module title="Valuation against the sector" source="ratios">
              <MiniChart kind="bar" cats={['P/E fwd', 'EV/EBITDA', 'P/S']} fmt={(v) => v.toFixed(0)} caption="Lower means cheaper per unit of earnings, cash flow or sales." series={[{ name: 'NVDA', color: NVDA_COLOR, values: [34.2, 26.4, 19.8] }, { name: 'AMD', color: AMD_COLOR, values: [28.9, 21.7, 8.2] }, { name: 'Sector', color: SECTOR_COLOR, values: [24.8, 18.9, 5.3] }]} />
            </Module>
            <Module title="Risk, last year" source="computed from prices">
              <MiniChart kind="bar" cats={['Volatility', 'Worst drawdown']} fmt={(v) => `${v.toFixed(0)}%`} caption="Annualised volatility, and the deepest fall from a peak." series={[{ name: 'NVDA', color: NVDA_COLOR, values: [sa.vol * 100, Math.abs(sa.dd) * 100] }, { name: 'AMD', color: AMD_COLOR, values: [sb.vol * 100, Math.abs(sb.dd) * 100] }]} />
            </Module>
          </div>
        ),
      },
      {
        title: 'Side by side',
        node: (
          <Module title="Side by side" source="fundamentals + prices">
            <CompareTable ret={[sa.ret, sb.ret]} vol={[sa.vol, sb.vol]} dd={[sa.dd, sb.dd]} range="1Y" />
          </Module>
        ),
      },
      {
        title: 'Valuation table',
        node: (
          <Module title="Valuation measures" source="ratios">
            <ValuationTable />
          </Module>
        ),
      },
      {
        title: 'Earnings and consensus',
        node: (
          <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
            <Module title="Earnings against expectations" source="estimates"><EarningsComparison /></Module>
            <Module title="Analyst consensus" source="analysts"><AnalystConsensus /></Module>
          </div>
        ),
      },
      {
        title: 'Statements',
        node: (
          <Module title="Financial statements" source="filings">
            <FinancialReports />
          </Module>
        ),
      },
      {
        title: 'In the news',
        node: (
          <Module title="In the news" source="news feed">
            <NewsCard />
          </Module>
        ),
      },
      {
        title: 'Verdict',
        node: (
          <Module title="Verdict and next steps" source="written by the agent">
            <div className="px-4 py-4">
              <p className="text-[14px] leading-[1.7] text-[var(--chat-muted)]">
                For growth, and a willingness to sit through sharper drawdowns, <B>NVDA</B> has been the better business and the better stock. For a lower multiple and smaller swings, <B>AMD</B> is the steadier choice, with less of the upside. This is analysis of the data above, not advice, and the agent has no way to place trades.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {['Run Monte Carlo on both', 'Show correlation and overlap', 'Add both to my watchlist', 'Keep this report current'].map((c) => (
                  <button key={c} type="button" onClick={() => setChip(c)} className={cn('chat-suggest-row rounded-full px-3 py-1.5 text-[0.75rem]', chip === c && 'border-[var(--chat-border-h)] text-[var(--chat-text)]')}>{c}</button>
                ))}
              </div>
              {chip && <p className="as-fade mt-3 text-[0.75rem] text-[var(--chat-muted)]">In the app this starts now and adds its result to the page.</p>}
            </div>
          </Module>
        ),
      },
      {
        title: 'Sources',
        node: (
          <Module title="Sources" source="every figure links here">
            <table className="w-full text-[0.8125rem]">
              <tbody>
                {SOURCES.map(([n, who, what]) => (
                  <tr key={n} className="border-t border-[var(--chat-border)] first:border-t-0">
                    <td className="w-10 py-2.5 pl-4 tabular-nums text-[var(--chat-faint)]">[{n}]</td>
                    <td className="w-36 py-2.5 font-medium text-[var(--chat-text)]">{who}</td>
                    <td className="py-2.5 pr-4 text-[var(--chat-muted)]">{what}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Module>
        ),
      },
    ],
    [pa, pb, sa, sb, chip],
  );

  // Replay: the plan ticks through, then the sections arrive one by one.
  useEffect(() => {
    if (!seen) return;
    const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { setStep(PLAN.length); setShown(sections.length); return; }
    setStep(0);
    setShown(0);
    userScrolled.current = false;
    docRef.current?.scrollTo({ top: 0 });
    const timers: number[] = [];
    PLAN.forEach((_, i) => timers.push(window.setTimeout(() => setStep(i + 1), 500 + i * 520)));
    const start = 500 + PLAN.length * 520;
    for (let i = 0; i < sections.length; i++) timers.push(window.setTimeout(() => setShown(i + 1), start + i * 650));
    return () => timers.forEach(window.clearTimeout);
    // sections.length is constant; run changes on replay
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen, run]);

  // Follow the newest section while the page is being built, unless the visitor scrolls.
  useEffect(() => {
    if (shown === 0 || shown === sections.length || userScrolled.current) return;
    const el = sectionEls.current[shown - 1];
    const doc = docRef.current;
    if (el && doc) doc.scrollTo({ top: el.offsetTop - 12, behavior: 'smooth' });
  }, [shown, sections.length]);

  const goTo = useCallback((i: number) => {
    userScrolled.current = true;
    const el = sectionEls.current[i];
    if (el && docRef.current) docRef.current.scrollTo({ top: el.offsetTop - 12, behavior: 'smooth' });
  }, []);

  const done = shown >= sections.length;
  const cloud = model !== 0;

  return (
    <div ref={wrap} className="overflow-hidden rounded-lg border-[0.8px] border-foreground/[0.16] bg-background">
      {/* Breadcrumb bar, as on the Workspace page */}
      <div className="flex items-center gap-2 border-b border-foreground/[0.16] px-5 py-2.5 text-[0.8rem] text-[var(--chat-faint)]">
        <span>Reports</span><span>/</span><span className="text-[var(--chat-text)]">NVDA vs AMD</span>
        <button type="button" onClick={() => setRun((r) => r + 1)} className="ml-auto flex items-center gap-1.5 rounded-md px-2 py-1 transition-colors hover:text-[var(--chat-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />Replay
        </button>
        <span className="hidden text-[0.72rem] sm:inline">Sample data</span>
      </div>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <div
            ref={docRef}
            onWheel={() => { userScrolled.current = true; }}
            onTouchStart={() => { userScrolled.current = true; }}
            onPointerDown={() => { userScrolled.current = true; }}
            className="h-[min(86vh,900px)] overflow-y-auto scroll-smooth px-5 py-6 sm:px-8"
            tabIndex={0}
            aria-label="Report page"
          >
            <p className="text-[0.8rem] text-[var(--chat-faint)]">{shown === 0 ? 'Waiting for the agent' : `${shown} of ${sections.length} sections${done ? `, built by ${MODELS[model][0]}` : ', building'}`}</p>
            <h1 className="mt-1 text-[2.25rem] leading-[1.15] tracking-[-0.015em] text-foreground" style={{ fontFamily: 'var(--font-serif)' }}>NVDA vs AMD</h1>
            <div className="mt-8 space-y-9">
              {sections.slice(0, shown).map((s, i) => (
                <div key={s.title} ref={(el) => { sectionEls.current[i] = el; }} className="as-rise" style={{ ['--delay' as string]: '0s' }}>
                  {s.node}
                </div>
              ))}
              {shown === 0 && <p className="text-sm text-[var(--chat-faint)]">The agent is planning. Its steps are on the right.</p>}
            </div>
          </div>

          {/* Composer: the question, the mode, the model */}
          <div className="border-t border-foreground/[0.16] p-4">
            <div className="rounded-2xl border border-[var(--chat-border)] bg-[var(--chat-surface)] px-4 py-3">
              <div className="flex items-start gap-3">
                <p className="flex-1 text-[0.9rem] leading-snug text-[var(--chat-text)]">{PROMPT}</p>
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-[var(--chat-faint)]"><ArrowUp className="h-4 w-4" aria-hidden="true" /></span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <div role="group" aria-label="Mode" className="flex rounded-full border border-[var(--chat-border)] p-0.5 text-[0.72rem]">
                  {['Ask', 'Guide', 'Build'].map((m) => <span key={m} className={cn('rounded-full px-2.5 py-0.5', m === 'Build' ? 'bg-foreground/[0.1] text-[var(--chat-text)]' : 'text-[var(--chat-faint)]')}>{m}</span>)}
                </div>
                <ModelMenu value={model} onChange={setModel} />
                <span className="ml-auto text-[0.72rem] text-[var(--chat-faint)]">
                  {cloud ? `Only this question goes to ${MODELS[model][0]}. The app asks first.` : 'Nothing leaves this computer.'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Research agent rail */}
        <aside className="border-t border-foreground/[0.16] p-5 lg:border-l lg:border-t-0" aria-label="Research agent">
          <p className="text-[0.85rem] font-medium text-[var(--chat-text)]">Research agent</p>
          <p className="mt-1 text-[0.8rem] leading-snug text-[var(--chat-faint)]">Ask and the agent builds or changes this page. Every module stays tied to the tool that made it.</p>

          <p className="mt-6 flex items-center gap-2 text-[0.72rem] font-medium uppercase tracking-[1.6px] text-[var(--chat-faint)]">
            {!done && <i aria-hidden="true" className="live-dot h-1.5 w-1.5 rounded-full bg-positive" />}
            Plan
          </p>
          <ol className="mt-3 space-y-3">
            {PLAN.map(([what, how], i) => {
              const state = i < step ? 'done' : i === step ? 'doing' : 'todo';
              return (
                <li key={what} className={cn('flex gap-3 transition-opacity duration-300', state === 'todo' ? 'opacity-40' : 'opacity-100')}>
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center">
                    {state === 'done' ? <Check className="h-3.5 w-3.5 text-[var(--chat-muted)]" aria-label="done" /> : state === 'doing' ? <span className="h-3 w-3 animate-spin rounded-full border border-[var(--chat-faint)] border-t-transparent" aria-label="in progress" /> : <span className="h-1.5 w-1.5 rounded-full bg-[var(--chat-faint)]" aria-hidden="true" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[0.8125rem] leading-snug text-[var(--chat-text)]">{what}</span>
                    <span className="block font-mono text-[0.7rem] text-[var(--chat-faint)]">{how}</span>
                  </span>
                </li>
              );
            })}
          </ol>

          <p className="mt-7 text-[0.72rem] font-medium uppercase tracking-[1.6px] text-[var(--chat-faint)]">Sections</p>
          <ol className="mt-3 space-y-1">
            {sections.map((s, i) => (
              <li key={s.title}>
                <button
                  type="button"
                  disabled={i >= shown}
                  onClick={() => goTo(i)}
                  className={cn('flex w-full items-baseline gap-3 rounded-md px-1 py-1 text-left text-[0.8125rem] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', i < shown ? 'text-[var(--chat-muted)] hover:text-[var(--chat-text)]' : 'cursor-default text-[var(--chat-faint)] opacity-40')}
                >
                  <span className="w-4 tabular-nums text-[var(--chat-faint)]">{i + 1}</span>
                  {s.title}
                </button>
              </li>
            ))}
          </ol>

          <p className="mt-7 border-t border-[var(--chat-border)] pt-4 text-[0.75rem] leading-relaxed text-[var(--chat-faint)]">
            Kept current: prices refresh while the market is open, filings and estimates when they change. The agent reads data; it never trades.
          </p>
        </aside>
      </div>
    </div>
  );
}
