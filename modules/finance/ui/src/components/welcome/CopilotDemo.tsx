import { useEffect, useMemo, useState } from 'react';
import { ArrowUp, Check, GripHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AlphaStreamMark } from '@/components/brand/AlphaStreamMark';
import { AnalystConsensus, EarningsComparison, FinancialReports } from './ReportPanels';
import { PerformanceChart } from './PerformanceChart';
import { CompareTable } from './CompareTable';
import { NewsCard } from './NewsCard';
import { AMD_CANDLES, NVDA_CANDLES, RANGES, stats } from './sampleData';

const PROMPT = 'Compare NVDA and AMD over the last year and show me the risk';
const TOOLS = ['get_prices  NVDA, AMD  1y', 'get_fundamentals  NVDA, AMD', 'get_earnings  NVDA, AMD  actual vs estimate', 'get_filings  10-Q  latest', 'get_news  NVDA, AMD  7d', 'compute_risk  drawdown, volatility, beta'];
const WINDOW = { '1M': 'the last month', '3M': 'the last three months', '6M': 'the last six months', '1Y': 'the last year' } as const;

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

const pct = (v: number, plus = true) => `${v > 0 && plus ? '+' : ''}${(v * 100).toFixed(1)}%`;

/** Staggered reveal for each block of the answer. */
function Block({ i, children, className }: { i: number; children: React.ReactNode; className?: string }) {
  return <div className={cn('as-rise', className)} style={{ ['--delay' as string]: `${i * 0.35}s` }}>{children}</div>;
}
const H = ({ children }: { children: React.ReactNode }) => <h3 className="font-page-heading mt-8 text-[19px] font-semibold text-foreground">{children}</h3>;
const P = ({ children }: { children: React.ReactNode }) => <p className="text-[14.5px] leading-[1.7] text-muted-foreground">{children}</p>;
const B = ({ children }: { children: React.ReactNode }) => <strong className="font-semibold text-foreground">{children}</strong>;
const Cite = ({ n }: { n: number }) => <sup className="ml-0.5 cursor-default text-[10px] font-medium text-dim">[{n}]</sup>;

/** The Workspace co-pilot answering one question: a chat reply that mixes prose with live, interactive panels. Sample data only. */
export function CopilotDemo({ active }: { active: boolean }) {
  const [chars, setChars] = useState(0);
  const [phase, setPhase] = useState(0); // 0 typing, 1 tools, 2 answer
  const [tool, setTool] = useState(0);
  const [rangeIdx, setRangeIdx] = useState(3);
  const [chip, setChip] = useState<string | null>(null);

  useEffect(() => {
    if (!active) return;
    let t: ReturnType<typeof setTimeout>;
    if (phase === 0) {
      t = chars < PROMPT.length ? setTimeout(() => setChars((c) => c + 1), 28) : setTimeout(() => setPhase(1), 450);
    } else if (phase === 1) {
      t = tool < TOOLS.length ? setTimeout(() => setTool((x) => x + 1), 380) : setTimeout(() => setPhase(2), 450);
    }
    return () => clearTimeout(t);
  }, [active, chars, phase, tool]);

  const range = RANGES[rangeIdx];
  const built = phase >= 2;
  const sa = useMemo(() => stats(NVDA_CANDLES.slice(-range.n).map((c) => c.c)), [range]);
  const sb = useMemo(() => stats(AMD_CANDLES.slice(-range.n).map((c) => c.c)), [range]);
  const win = WINDOW[range.key];
  const eff = (s: { ret: number; vol: number }) => (s.ret / s.vol).toFixed(1);

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-background">
      <div className="flex items-center gap-2 border-b border-border px-4 py-2.5">
        <span className="text-xs font-semibold text-foreground">Workspace</span>
        <span className="text-xs text-dim">/ NVDA vs AMD</span>
        <span className="ml-auto text-[11px] text-dim">Sample data</span>
      </div>

      <div className="mx-auto max-w-3xl px-4 py-5 sm:px-6">
        {/* Question */}
        <div className="flex justify-end">
          <div className="min-h-[40px] max-w-[85%] rounded-2xl rounded-br-md border border-border bg-card px-4 py-2.5 text-sm text-foreground">
            {PROMPT.slice(0, chars)}
            {phase === 0 && <span className="as-caret text-muted-foreground">|</span>}
            {chars === 0 && <span className="text-dim">Ask the co-pilot to build something</span>}
          </div>
        </div>

        {/* Answer */}
        {phase >= 1 && (
          <div className="mt-6 flex gap-3">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border bg-card"><AlphaStreamMark className="h-4 w-4 text-primary" /></span>
            <div className="min-w-0 flex-1">
              <ul className="space-y-1 font-mono text-[11.5px]">
                {TOOLS.map((tl, i) => (
                  <li key={tl} className={cn('flex items-center gap-2 transition-opacity duration-300', i < tool || built ? 'text-muted-foreground opacity-100' : i === tool ? 'text-foreground opacity-100' : 'opacity-0')}>
                    {i < tool || built ? <Check className="h-3 w-3 text-muted-foreground" /> : <span className="h-3 w-3 animate-spin rounded-full border border-dim border-t-transparent" />}
                    {tl}
                  </li>
                ))}
              </ul>

              {built && (
                <div className="mt-5 space-y-4">
                  <Block i={0}>
                    <P>
                      <B>NVDA was the stronger stock and the riskier one.</B> Over {win} it returned <B>{pct(sa.ret)}</B> against <B>{pct(sb.ret)}</B> for AMD<Cite n={1} />, but it also fell further from its peak ({pct(sa.dd)} vs {pct(sb.dd)}) and swung more day to day. Measured per unit of volatility the gap is smaller: {eff(sa)} for NVDA and {eff(sb)} for AMD. The numbers below are linked: change the range on the chart and the text, tables and ratios follow.
                    </P>
                  </Block>

                  <Block i={1}>
                    <H>Price and risk</H>
                    <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[14.5px] leading-[1.7] text-muted-foreground marker:text-dim">
                      <li><B>Volatility:</B> {pct(sa.vol, false)} for NVDA, {pct(sb.vol, false)} for AMD, annualised.</li>
                      <li><B>Worst drawdown:</B> {pct(sa.dd)} for NVDA and {pct(sb.dd)} for AMD from their peaks in this window.</li>
                      <li><B>Beta:</B> 1.7 and 1.9, so both amplify the market, AMD slightly more<Cite n={2} />.</li>
                    </ul>
                  </Block>

                  <Block i={2}>
                    <Frame title="NVDA vs AMD" source="price feed" delay={0}>
                      <PerformanceChart range={range} onRange={(i) => setRangeIdx(i)} built={built} />
                    </Frame>
                    <p className="mt-2 text-[11px] text-dim">Figure 1. Both stocks rebased to 0% at the start of the range. Hover for any day.</p>
                  </Block>

                  <Block i={3}>
                    <H>Fundamentals: what the premium buys</H>
                    <div className="mt-2"><P>
                      NVDA's growth is in a different class: revenue is up <B>62%</B> year on year against <B>24%</B>, with an operating margin of <B>60.5%</B> versus <B>22.1%</B><Cite n={2} />. You pay for that, but less than it looks. NVDA trades at 34.2x forward earnings against 28.9x for AMD, and its PEG is lower (1.1 vs 1.6), so the extra growth more than covers the multiple.
                    </P></div>
                  </Block>
                  <Block i={4}>
                    <Frame title="NVDA vs AMD" source="fundamentals + prices" delay={0}>
                      <CompareTable ret={[sa.ret, sb.ret]} vol={[sa.vol, sb.vol]} dd={[sa.dd, sb.dd]} range={range.key} />
                    </Frame>
                  </Block>

                  <Block i={5}>
                    <H>Earnings: who delivers against expectations</H>
                    <div className="mt-2"><P>
                      NVDA beat estimates in <B>5 of the last 6</B> quarters and AMD in <B>4 of 6</B><Cite n={3} />. Surprises are similar in size, so neither company is leaning on a single large beat. NVDA's one miss was small ({'-'}3.7% in Q4 '25), and the Street currently leans further toward Buy on NVDA.
                    </P></div>
                  </Block>
                  <Block i={6}>
                    <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr]">
                      <Frame title="Earnings vs expected" source="estimates" delay={0}><EarningsComparison /></Frame>
                      <Frame title="Analyst consensus" source="analysts" delay={0}><AnalystConsensus /></Frame>
                    </div>
                  </Block>

                  <Block i={7}>
                    <H>From the filings</H>
                    <div className="mt-2"><P>
                      In the latest quarterly filings NVDA reported revenue of <B>$44.1B</B> and net income of <B>$26.4B</B>, while AMD reported <B>$8.9B</B> and <B>$2.2B</B><Cite n={4} />. Consensus expects both to grow again next quarter (estimates in italics). Margins at NVDA are drifting down slowly from a very high base; AMD's are creeping up.
                    </P></div>
                  </Block>
                  <Block i={8}>
                    <Frame title="Financial reports" source="filings" delay={0}><FinancialReports /></Frame>
                  </Block>

                  <Block i={9}>
                    <H>In the news</H>
                    <div className="mt-2"><P>One story from the past week bears directly on the comparison:</P></div>
                    <Frame title="News" source="news feed" delay={0} className="mt-3"><NewsCard /></Frame>
                  </Block>

                  <Block i={10}>
                    <H>Bottom line</H>
                    <div className="mt-2"><P>
                      If you want growth and can sit through sharper drawdowns, <B>NVDA</B> has been the better business and, over {win}, the better stock. If you prefer a lower multiple and smaller swings, <B>AMD</B> is the steadier choice, with less of the upside. This is analysis from the data above, not advice, and the co-pilot cannot place trades.
                    </P></div>
                    <p className="mt-3 text-[11px] text-dim">Sources: [1] price feed [2] fundamentals [3] earnings estimates [4] SEC filings. All figures here are sample data.</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {['Run Monte Carlo on both', 'Show correlation and overlap', 'Add both to my watchlist', 'Save as note in Notebook'].map((c) => (
                        <button key={c} type="button" onClick={() => setChip(c)} className={cn('rounded-full border px-3 py-1.5 text-xs transition-colors', chip === c ? 'border-foreground/50 bg-card text-foreground' : 'border-border text-muted-foreground hover:bg-card hover:text-foreground')}>{c}</button>
                      ))}
                    </div>
                    {chip && <p className="as-fade mt-3 text-xs text-muted-foreground">In the app this would start now and add its result to the Workspace.</p>}
                  </Block>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Composer */}
        <div className="mt-8 flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3">
          <span className="flex-1 text-sm text-dim">Ask a follow-up</span>
          <span className="hidden rounded-md border border-border px-2 py-0.5 text-[11px] text-dim sm:inline">Local model</span>
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-muted text-dim"><ArrowUp className="h-4 w-4" /></span>
        </div>
      </div>
      <p className="border-t border-border px-4 py-2 text-[11px] text-dim">Illustration with sample data. In the app every figure comes from a tool and shows its source.</p>
    </div>
  );
}
