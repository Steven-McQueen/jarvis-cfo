import { useState } from 'react';
import { cn } from '@/lib/utils';

// Sample data only, shaped like the stock page's Earnings and Financial Reports sections.
const QUARTERS = ["Q2 '25", "Q3 '25", "Q4 '25", "Q1 '26", "Q2 '26", "Q3 '26"];
export const EARNINGS = {
  NVDA: { est: [0.64, 0.74, 0.81, 0.93, 0.76, 0.89], act: [0.68, 0.81, 0.78, 1.05, 0.82, 0.96] },
  AMD: { est: [0.54, 0.62, 0.70, 0.69, 0.74, 0.80], act: [0.58, 0.66, 0.69, 0.74, 0.78, 0.79] },
} as const;

/** One company's earnings vs expected: hollow dot = analyst estimate, filled dot = actual (green beat, red miss). */
function EarningsDots({ ticker, color }: { ticker: 'NVDA' | 'AMD'; color: string }) {
  const { est, act } = EARNINGS[ticker];
  const W = 330, H = 170, L = 42, R = 8, T = 10, B = 40;
  const all = [...est, ...act];
  const step = 0.2;
  const lo = Math.floor((Math.min(...all) - 0.05) / step) * step, hi = Math.ceil((Math.max(...all) + 0.05) / step) * step;
  const ticks: number[] = [];
  for (let v = lo; v <= hi + 0.001; v += step) ticks.push(+v.toFixed(2));
  const x = (i: number) => L + ((i + 0.5) / QUARTERS.length) * (W - L - R);
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const beats = act.filter((v, i) => v >= est[i]).length;
  return (
    <div className="px-4 pb-4 pt-3">
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="flex items-center gap-1.5 font-semibold text-foreground"><i className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />{ticker}</span>
        <span className="text-muted-foreground">Beat <span className="font-semibold tabular-nums text-foreground">{beats} of {est.length}</span></span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" aria-hidden="true">
        {ticks.map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="hsl(var(--border))" strokeOpacity="0.6" strokeDasharray="3 3" />
            <text x={L - 8} y={y(v) + 3.5} textAnchor="end" fontSize="10" fill="hsl(0 0% 50%)" fontFamily="Inter, sans-serif">${v.toFixed(2)}</text>
          </g>
        ))}
        {QUARTERS.map((q, i) => {
          const beat = act[i] >= est[i];
          const surprise = (act[i] / est[i] - 1) * 100;
          const d = `${i * 0.12 + 0.2}s`;
          const col = beat ? 'hsl(var(--positive) / 0.85)' : 'hsl(var(--negative) / 0.85)';
          return (
            <g key={q}>
              <line x1={x(i)} x2={x(i)} y1={y(est[i])} y2={y(act[i])} stroke={col} strokeOpacity="0.45" strokeWidth="1.5" className="as-fade" style={{ ['--delay' as string]: d }} />
              <circle cx={x(i)} cy={y(est[i])} r="5.5" fill="hsl(var(--card))" stroke="hsl(var(--muted-foreground))" strokeWidth="1.75" className="as-pop" style={{ ['--delay' as string]: d, transformBox: 'fill-box', transformOrigin: 'center' }} />
              <circle cx={x(i)} cy={y(act[i])} r="6" fill={col} className="as-pop" style={{ ['--delay' as string]: `${i * 0.12 + 0.4}s`, transformBox: 'fill-box', transformOrigin: 'center' }} />
              <text x={x(i)} y={H - 22} textAnchor="middle" fontSize="9.5" fill="hsl(0 0% 50%)" fontFamily="Inter, sans-serif">{q}</text>
              <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="9.5" fontWeight="600" fill={col} fontFamily="Inter, sans-serif">{surprise > 0 ? '+' : ''}{surprise.toFixed(1)}%</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** Earnings vs expected, both companies side by side. */
export function EarningsComparison() {
  return (
    <div>
      <div className="flex items-center gap-4 border-b border-border px-4 py-2 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full border-[1.5px] border-muted-foreground bg-card" />Estimate</span>
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-primary" />Beat</span>
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-negative" />Miss</span>
        <span className="ml-auto text-dim">EPS, surprise % under each quarter</span>
      </div>
      <div className="grid md:grid-cols-2 md:divide-x md:divide-border">
        <EarningsDots ticker="NVDA" color="hsl(var(--foreground))" />
        <EarningsDots ticker="AMD" color="hsl(var(--foreground) / 0.45)" />
      </div>
    </div>
  );
}

const COLS = ["Q3 '25", "Q4 '25", "Q1 '26", "Q2 '26", "Q3 '26E"];
type Row = { label: string; vals: string[]; bold?: boolean };
const REPORTS: Record<'NVDA' | 'AMD', Row[]> = {
  NVDA: [
    { label: 'Revenue', vals: ['$30.0B', '$35.1B', '$39.3B', '$44.1B', '$46.7B'], bold: true },
    { label: 'Gross margin', vals: ['75.1%', '74.6%', '73.0%', '72.4%', '72.0%'] },
    { label: 'Operating margin', vals: ['62.1%', '62.4%', '61.7%', '60.5%', '60.0%'] },
    { label: 'Net income', vals: ['$16.6B', '$19.3B', '$22.1B', '$26.4B', '$27.9B'], bold: true },
    { label: 'EPS (diluted)', vals: ['$0.67', '$0.78', '$0.89', '$1.05', '$1.11'] },
  ],
  AMD: [
    { label: 'Revenue', vals: ['$7.4B', '$7.7B', '$8.1B', '$8.9B', '$9.3B'], bold: true },
    { label: 'Gross margin', vals: ['53.1%', '53.6%', '53.9%', '54.2%', '54.5%'] },
    { label: 'Operating margin', vals: ['21.0%', '21.5%', '22.0%', '22.1%', '22.4%'] },
    { label: 'Net income', vals: ['$1.7B', '$1.8B', '$2.0B', '$2.2B', '$2.3B'], bold: true },
    { label: 'EPS (diluted)', vals: ['$0.43', '$0.46', '$0.52', '$0.56', '$0.59'] },
  ],
};

/** Financial reports: a statement table with a company switch; the next quarter is an estimate. */
export function FinancialReports() {
  const [t, setT] = useState<'NVDA' | 'AMD'>('NVDA');
  const rows = REPORTS[t];
  return (
    <div>
      <div className="flex gap-0.5 px-4 pt-3">
        <div className="flex gap-0.5 rounded-lg bg-muted/60 p-0.5 text-[11px] font-medium">
          {(['NVDA', 'AMD'] as const).map((k) => (
            <button key={k} type="button" onClick={() => setT(k)} className={cn('rounded-md px-2.5 py-1 transition-colors', t === k ? 'bg-card text-foreground shadow-sm' : 'text-dim hover:text-foreground')}>{k}</button>
          ))}
        </div>
        <span className="ml-auto self-center text-[11px] text-dim">Quarterly, income statement</span>
      </div>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[460px] text-xs">
          <thead>
            <tr className="border-b border-border text-dim">
              <th className="px-4 py-2 text-left font-normal" />
              {COLS.map((c, i) => (
                <th key={c} className={cn('px-3 py-2 text-right font-normal', i === COLS.length - 1 && 'italic')}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody key={t}>
            {rows.map((r, ri) => (
              <tr key={r.label} className="as-fade border-b border-border/70 last:border-0" style={{ ['--delay' as string]: `${ri * 0.08}s` }}>
                <td className={cn('px-4 py-2.5', r.bold ? 'font-semibold text-foreground' : 'text-muted-foreground')}>{r.label}</td>
                {r.vals.map((v, i) => (
                  <td key={i} className={cn('px-3 py-2.5 text-right tabular-nums', r.bold ? 'font-semibold text-foreground' : 'text-foreground', i === r.vals.length - 1 && 'italic text-muted-foreground')}>{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const CONSENSUS = [
  { t: 'NVDA', buy: 88, hold: 10, sell: 2, target: '+14%' },
  { t: 'AMD', buy: 71, hold: 25, sell: 4, target: '+9%' },
];

/** Analyst consensus: share of Buy, Hold and Sell ratings, and implied move to the mean target. */
export function AnalystConsensus() {
  return (
    <div className="space-y-4 px-4 pb-4 pt-3">
      {CONSENSUS.map((c, i) => (
        <div key={c.t}>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-semibold text-foreground">{c.t}</span>
            <span className="text-muted-foreground">Mean target <span className="font-semibold tabular-nums text-foreground">{c.target}</span></span>
          </div>
          <div className="flex h-2 overflow-hidden rounded-full bg-muted">
            {[[c.buy, 'hsl(var(--foreground) / 0.75)'], [c.hold, 'hsl(var(--muted-foreground) / 0.45)'], [c.sell, 'hsl(var(--negative) / 0.75)']].map(([w, col], k) => (
              <div key={k} className="as-grow h-full" style={{ width: `${w}%`, background: col as string, ['--delay' as string]: `${0.3 + i * 0.15 + k * 0.1}s` }} />
            ))}
          </div>
          <div className="mt-1.5 flex gap-4 text-[11px] text-dim tabular-nums"><span>Buy {c.buy}%</span><span>Hold {c.hold}%</span><span>Sell {c.sell}%</span></div>
        </div>
      ))}
    </div>
  );
}
