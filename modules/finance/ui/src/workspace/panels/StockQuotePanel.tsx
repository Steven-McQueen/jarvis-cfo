import { useQuery } from '@tanstack/react-query';
import { API_BASE_URL } from '@/config/api';
import { cn } from '@/lib/utils';

interface StockDetail {
  ticker: string;
  name: string;
  sector?: string;
  price?: number;
  change1D?: number;
  change1M?: number;
  changeYTD?: number;
  change1Y?: number;
  marketCap?: number;
  peRatio?: number;
  eps?: number;
  dividendYield?: number;
  beta?: number;
  high1Y?: number;
  low1Y?: number;
}

function fmtNum(v: number | undefined, digits = 2): string {
  return typeof v === 'number' && Number.isFinite(v) ? v.toFixed(digits) : '-';
}

function fmtCap(v: number | undefined): string {
  if (typeof v !== 'number' || !Number.isFinite(v)) return '-';
  if (v >= 1e12) return `${(v / 1e12).toFixed(2)}T`;
  if (v >= 1e9) return `${(v / 1e9).toFixed(1)}B`;
  if (v >= 1e6) return `${(v / 1e6).toFixed(0)}M`;
  return v.toFixed(0);
}

function Change({ label, value }: { label: string; value?: number }) {
  const ok = typeof value === 'number' && Number.isFinite(value);
  return (
    <div className="flex flex-col gap-0.5">
      {/* Labels use the Intelligence faint tone (--chat-faint in index.css); gains and losses use --positive and --negative */}
      <span className="text-[0.7rem] uppercase tracking-wider text-[var(--chat-faint)]">{label}</span>
      <span className={cn('text-sm font-medium', ok && value! >= 0 ? 'text-positive' : ok ? 'text-negative' : 'text-[var(--chat-muted)]')}>
        {ok ? `${value! >= 0 ? '+' : ''}${value!.toFixed(2)}%` : '-'}
      </span>
    </div>
  );
}

/** Key quote and valuation numbers for one ticker, from /api/stock/{ticker}. */
export function StockQuotePanel({ symbol }: { symbol: string }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['workspace', 'stock', symbol],
    queryFn: async (): Promise<StockDetail> => {
      const res = await fetch(`${API_BASE_URL}/api/stock/${encodeURIComponent(symbol)}`);
      if (!res.ok) throw new Error(res.status === 404 ? `${symbol} was not found` : `Could not load ${symbol}`);
      return res.json();
    },
    refetchInterval: 60_000,
  });

  if (isLoading) return <p className="p-4 text-sm text-muted-foreground">Loading {symbol}...</p>;
  if (error || !data) return <p className="p-4 text-sm text-negative">{(error as Error)?.message ?? 'No data'}</p>;

  const stats: [string, string][] = [
    ['Market cap', fmtCap(data.marketCap)],
    ['P/E', fmtNum(data.peRatio, 1)],
    ['EPS', fmtNum(data.eps)],
    ['Div. yield', typeof data.dividendYield === 'number' ? `${data.dividendYield.toFixed(2)}%` : '-'],
    ['Beta', fmtNum(data.beta)],
    ['52w range', `${fmtNum(data.low1Y)} - ${fmtNum(data.high1Y)}`],
  ];

  return (
    <div className="space-y-5 p-5">
      <div>
        <p className="truncate text-[0.8125rem] text-[var(--chat-muted)]">
          {data.name}
          {data.sector ? ` · ${data.sector}` : ''}
        </p>
        <div className="mt-1 flex items-baseline justify-between gap-2">
          <span className="text-[0.8125rem] uppercase tracking-wider text-[var(--chat-faint)]">{data.ticker}</span>
          <span className="text-[1.6rem] font-semibold leading-tight text-[var(--chat-text)]">{fmtNum(data.price)}</span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-3">
        <Change label="1D" value={data.change1D} />
        <Change label="1M" value={data.change1M} />
        <Change label="YTD" value={data.changeYTD} />
        <Change label="1Y" value={data.change1Y} />
      </div>
      <dl className="grid grid-cols-1 text-[0.875rem]">
        {stats.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-2 border-t border-[var(--chat-border)] py-2">
            <dt className="text-[var(--chat-muted)]">{k}</dt>
            <dd className="font-medium text-[var(--chat-text)]">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
