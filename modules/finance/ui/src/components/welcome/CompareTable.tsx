import { cn } from '@/lib/utils';

interface Row { label: string; a: number; b: number; fmt: (v: number) => string; better: 'high' | 'low' | 'none' }
interface Group { title: string; rows: Row[] }

const x = (v: number) => `${v.toFixed(1)}x`;
const p = (v: number) => `${v.toFixed(1)}%`;
const sp = (v: number) => `${v > 0 ? '+' : ''}${v.toFixed(1)}%`;

/** Side-by-side comparison: grouped metrics, a bar per company, and a marker on the leader. Sample values. */
export function CompareTable({ ret, vol, dd, range }: { ret: [number, number]; vol: [number, number]; dd: [number, number]; range: string }) {
  const groups: Group[] = [
    { title: 'Valuation', rows: [
      { label: 'Market cap', a: 3.6, b: 0.26, fmt: (v) => `$${v}T`, better: 'none' },
      { label: 'P/E (forward)', a: 34.2, b: 28.9, fmt: x, better: 'low' },
      { label: 'PEG', a: 1.1, b: 1.6, fmt: (v) => v.toFixed(1), better: 'low' },
    ] },
    { title: 'Growth and profitability', rows: [
      { label: 'Revenue growth, YoY', a: 62, b: 24, fmt: p, better: 'high' },
      { label: 'Gross margin', a: 73, b: 53.4, fmt: p, better: 'high' },
      { label: 'Operating margin', a: 60.5, b: 22.1, fmt: p, better: 'high' },
      { label: 'Free cash flow yield', a: 2.1, b: 1.8, fmt: p, better: 'high' },
    ] },
    { title: `Price behaviour, ${range}`, rows: [
      { label: 'Total return', a: ret[0] * 100, b: ret[1] * 100, fmt: sp, better: 'high' },
      { label: 'Volatility, annualised', a: vol[0] * 100, b: vol[1] * 100, fmt: p, better: 'low' },
      { label: 'Max drawdown', a: Math.abs(dd[0]) * 100, b: Math.abs(dd[1]) * 100, fmt: (v) => `-${v.toFixed(1)}%`, better: 'low' },
      { label: 'Beta', a: 1.7, b: 1.9, fmt: (v) => v.toFixed(1), better: 'low' },
    ] },
    { title: 'Street view', rows: [
      { label: 'Analysts rating Buy', a: 88, b: 71, fmt: (v) => `${v}%`, better: 'high' },
      { label: 'Earnings beats, last 6', a: 5, b: 4, fmt: (v) => `${v} of 6`, better: 'high' },
    ] },
  ];

  const wins = [0, 0];
  let scored = 0;
  groups.forEach((g) => g.rows.forEach((r) => {
    if (r.better === 'none') return;
    scored++;
    const aWins = r.better === 'high' ? r.a > r.b : r.a < r.b;
    wins[aWins ? 0 : 1]++;
  }));

  let seq = 0;
  return (
    <div>
      <div className="grid grid-cols-[minmax(110px,1.1fr)_1fr_1fr] items-center gap-x-4 border-b border-border px-4 py-2.5 text-xs">
        <span />
        <span className="flex items-center gap-1.5 font-semibold text-foreground"><i className="h-1.5 w-1.5 rounded-full bg-foreground" />NVDA</span>
        <span className="flex items-center gap-1.5 font-semibold text-foreground"><i className="h-1.5 w-1.5 rounded-full" style={{ background: 'hsl(var(--foreground) / 0.45)' }} />AMD</span>
      </div>
      {groups.map((g) => (
        <div key={g.title}>
          <div className="bg-muted/30 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-dim">{g.title}</div>
          {g.rows.map((r) => {
            const max = Math.max(r.a, r.b) || 1;
            const aWin = r.better !== 'none' && (r.better === 'high' ? r.a > r.b : r.a < r.b);
            const bWin = r.better !== 'none' && !aWin;
            const i = seq++;
            const cell = (v: number, win: boolean, color: string) => (
              <div>
                <div className="flex items-center gap-1.5">
                  <span className={cn('tabular-nums', win ? 'font-semibold text-foreground' : 'text-muted-foreground')}>{r.fmt(v)}</span>
                  {win && <i className="h-1 w-1 rounded-full bg-primary" aria-label="leads" />}
                </div>
                <div className="mt-1 h-[3px] overflow-hidden rounded-full bg-muted">
                  <div className="as-grow h-full rounded-full" style={{ width: `${Math.max(4, (Math.abs(v) / Math.abs(max)) * 100)}%`, background: win ? color : 'hsl(var(--muted-foreground) / 0.3)', ['--delay' as string]: `${0.4 + i * 0.05}s` }} />
                </div>
              </div>
            );
            return (
              <div key={r.label} className="grid grid-cols-[minmax(110px,1.1fr)_1fr_1fr] items-center gap-x-4 border-b border-border/60 px-4 py-2 text-xs last:border-0">
                <span className="text-muted-foreground">{r.label}</span>
                {cell(r.a, aWin, 'hsl(var(--foreground) / 0.8)')}
                {cell(r.b, bWin, 'hsl(var(--foreground) / 0.8)')}
              </div>
            );
          })}
        </div>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/20 px-4 py-3 text-xs">
        <p className="text-muted-foreground"><span className="font-semibold text-foreground">NVDA leads on {wins[0]} of {scored}</span> measures, mostly growth and margins. AMD is {wins[1]} of {scored}, with the lower valuation multiples.</p>
        <span className="text-[11px] text-dim">Dot marks the leader. Sample values.</span>
      </div>
    </div>
  );
}
