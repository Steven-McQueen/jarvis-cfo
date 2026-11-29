import { useEffect, useMemo, useState } from 'react';
import { ArrowUp, Check, GripHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AnalystConsensus, EarningsVsExpected, FinancialReports } from './ReportPanels';
import { CandleChart } from './CandleChart';
import { CompareTable } from './CompareTable';
import { AMD_CANDLES, NVDA_CANDLES, RANGES, stats } from './sampleData';

const PROMPT = 'Compare NVDA and AMD over the last year and show me the risk';
const TOOLS = ['get_prices  NVDA, AMD  1y', 'get_fundamentals  NVDA, AMD', 'get_earnings  NVDA  actual vs estimate', 'compute_risk  drawdown, volatility, beta'];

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

/** Looping mock of the Workspace co-pilot, drawn from the app's own stock-page components. Sample data only. */
export function CopilotDemo({ active }: { active: boolean }) {
  const [chars, setChars] = useState(0);
  const [phase, setPhase] = useState(0); // 0 typing, 1 tools, 2 panels, 3 hold
  const [tool, setTool] = useState(0);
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
      t = setTimeout(() => { if (!touched) setRangeIdx((r) => (r + 1) % RANGES.length); }, 6000);
    }
    return () => clearTimeout(t);
  }, [active, chars, phase, tool, rangeIdx, touched]);

  const range = RANGES[rangeIdx];
  const built = phase >= 2;
  const sa = useMemo(() => stats(NVDA_CANDLES.slice(-range.n).map((c) => c.c)), [range]);
  const sb = useMemo(() => stats(AMD_CANDLES.slice(-range.n).map((c) => c.c)), [range]);

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-background">
      <div className="flex items-center gap-2 border-b border-border px-4 py-2.5">
        <span className="text-xs font-semibold text-foreground">Workspace</span>
        <span className="text-xs text-dim">/ NVDA vs AMD</span>
        <span className="ml-auto text-[11px] text-dim">Sample data</span>
      </div>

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

      <div className="grid min-h-[420px] items-start gap-3 p-3 lg:grid-cols-[1.6fr_1fr]">
        {built && (
          <Frame title="NVDA price" source="price feed">
            <CandleChart range={range} onRange={(i) => { setRangeIdx(i); setTouched(true); }} built={built} />
          </Frame>
        )}
        {built && (
          <div className="space-y-3">
            <Frame title="Earnings vs expected" source="estimates" delay={0.4}>
              <EarningsVsExpected />
            </Frame>
            <Frame title="Analyst consensus" source="analysts" delay={0.5}>
              <AnalystConsensus />
            </Frame>
          </div>
        )}
        {built && (
          <Frame title="NVDA vs AMD" source="fundamentals + prices" delay={0.6} className="lg:col-span-2">
            <CompareTable ret={[sa.ret, sb.ret]} vol={[sa.vol, sb.vol]} dd={[sa.dd, sb.dd]} range={range.key} />
          </Frame>
        )}
        {built && (
          <Frame title="Financial reports" source="filings" delay={0.8} className="lg:col-span-2">
            <FinancialReports />
          </Frame>
        )}
        {!built && <div className="col-span-full flex items-center justify-center text-xs text-dim">Panels will appear here</div>}
      </div>
      <p className="border-t border-border px-4 py-2 text-[11px] text-dim">Illustration with sample data. In the app every figure comes from a tool and shows its source.</p>
    </div>
  );
}
