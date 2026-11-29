import { cn } from '@/lib/utils';

// Sample data only, shaped like the stock page's Earnings and Financial Reports sections.
const QUARTERS = ["Q2 '25", "Q3 '25", "Q4 '25", "Q1 '26", "Q2 '26", "Q3 '26"];
const EST = [0.64, 0.74, 0.81, 0.93, 0.76, 0.89];
const ACT = [0.68, 0.81, 0.78, 1.05, 0.82, 0.96];

/** Earnings vs expected: hollow dot = analyst estimate, filled dot = actual (green beat, red miss). */
export function EarningsVsExpected() {
  const W = 320, H = 190, L = 44, R = 12, T = 12, B = 44;
  const lo = 0.5, hi = 1.1;
  const x = (i: number) => L + ((i + 0.5) / QUARTERS.length) * (W - L - R);
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  return (
    <div className="px-4 pb-4 pt-3">
      <div className="mb-1 flex items-center gap-4 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full border-[1.5px] border-muted-foreground bg-card" />Estimate</span>
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-primary" />Beat</span>
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-negative" />Miss</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" aria-hidden="true">
        {[0.5, 0.7, 0.9, 1.1].map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="hsl(var(--border))" strokeOpacity="0.6" strokeDasharray="3 3" />
            <text x={L - 8} y={y(v) + 3.5} textAnchor="end" fontSize="10" fill="hsl(0 0% 50%)" fontFamily="Inter, sans-serif">${v.toFixed(2)}</text>
          </g>
        ))}
        {QUARTERS.map((q, i) => {
          const beat = ACT[i] >= EST[i];
          const surprise = (ACT[i] / EST[i] - 1) * 100;
          const d = `${i * 0.14 + 0.2}s`;
          return (
            <g key={q}>
              <line x1={x(i)} x2={x(i)} y1={y(EST[i])} y2={y(ACT[i])} stroke={beat ? 'hsl(var(--primary))' : 'hsl(var(--negative))'} strokeOpacity="0.45" strokeWidth="1.5" className="as-fade" style={{ ['--delay' as string]: d }} />
              <circle cx={x(i)} cy={y(EST[i])} r="6" fill="hsl(var(--card))" stroke="hsl(var(--muted-foreground))" strokeWidth="1.75" className="as-pop" style={{ ['--delay' as string]: d, transformBox: 'fill-box', transformOrigin: 'center' }} />
              <circle cx={x(i)} cy={y(ACT[i])} r="6.5" fill={beat ? 'hsl(var(--primary))' : 'hsl(var(--negative))'} className="as-pop" style={{ ['--delay' as string]: `${i * 0.14 + 0.45}s`, transformBox: 'fill-box', transformOrigin: 'center' }} />
              <text x={x(i)} y={H - 24} textAnchor="middle" fontSize="10" fill="hsl(0 0% 50%)" fontFamily="Inter, sans-serif">{q}</text>
              <text x={x(i)} y={H - 9} textAnchor="middle" fontSize="10" fontWeight="600" fill={beat ? 'hsl(var(--primary))' : 'hsl(var(--negative))'} fontFamily="Inter, sans-serif" className="as-fade" style={{ ['--delay' as string]: `${i * 0.14 + 0.8}s` }}>
                {surprise > 0 ? '+' : ''}{surprise.toFixed(1)}%
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

const COLS = ["Q3 '25", "Q4 '25", "Q1 '26", "Q2 '26", "Q3 '26E"];
const ROWS: { label: string; vals: string[]; bold?: boolean }[] = [
  { label: 'Revenue', vals: ['$30.0B', '$35.1B', '$39.3B', '$44.1B', '$46.7B'], bold: true },
  { label: 'Gross margin', vals: ['75.1%', '74.6%', '73.0%', '72.4%', '72.0%'] },
  { label: 'Operating margin', vals: ['62.1%', '62.4%', '61.7%', '60.5%', '60.0%'] },
  { label: 'Net income', vals: ['$16.6B', '$19.3B', '$22.1B', '$26.4B', '$27.9B'], bold: true },
  { label: 'EPS (diluted)', vals: ['$0.67', '$0.78', '$0.89', '$1.05', '$1.11'] },
];

/** Financial reports: a statement table with the next quarter shown as an estimate. */
export function FinancialReports() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[460px] text-xs">
        <thead>
          <tr className="border-b border-border text-dim">
            <th className="px-4 py-2 text-left font-normal" />
            {COLS.map((c, i) => (
              <th key={c} className={cn('px-3 py-2 text-right font-normal', i === COLS.length - 1 && 'italic')}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r, ri) => (
            <tr key={r.label} className="as-fade border-b border-border/70 last:border-0" style={{ ['--delay' as string]: `${0.3 + ri * 0.12}s` }}>
              <td className={cn('px-4 py-2.5', r.bold ? 'font-semibold text-foreground' : 'text-muted-foreground')}>{r.label}</td>
              {r.vals.map((v, i) => (
                <td key={i} className={cn('px-3 py-2.5 text-right tabular-nums', r.bold ? 'font-semibold text-foreground' : 'text-foreground', i === r.vals.length - 1 && 'italic text-muted-foreground')}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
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
            {[[c.buy, 'hsl(var(--positive))'], [c.hold, 'hsl(var(--warning))'], [c.sell, 'hsl(var(--negative))']].map(([w, col], k) => (
              <div key={k} className="as-grow h-full" style={{ width: `${w}%`, background: col as string, ['--delay' as string]: `${0.3 + i * 0.15 + k * 0.1}s` }} />
            ))}
          </div>
          <div className="mt-1.5 flex gap-4 text-[11px] text-dim tabular-nums"><span>Buy {c.buy}%</span><span>Hold {c.hold}%</span><span>Sell {c.sell}%</span></div>
        </div>
      ))}
    </div>
  );
}
