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
    <div className="flex flex-col">
      {/* Colours: --muted-foreground, --positive, --negative tokens from index.css */}
      <span className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</span>
      <span className={cn('text-sm font-medium', ok && value! >= 0 ? 'text-positive' : ok ? 'text-negative' : 'text-muted-foreground')}>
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
    <div className="space-y-4 p-4">
      <div>
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-lg font-semibold text-foreground">{data.ticker}</span>
          <span className="text-2xl font-semibold text-foreground">{fmtNum(data.price)}</span>
        </div>
        <p className="truncate text-xs text-muted-foreground">
          {data.name}
          {data.sector ? ` · ${data.sector}` : ''}
        </p>
      </div>
      <div className="grid grid-cols-4 gap-2">
        <Change label="1D" value={data.change1D} />
        <Change label="1M" value={data.change1M} />
        <Change label="YTD" value={data.changeYTD} />
        <Change label="1Y" value={data.change1Y} />
      </div>
      <dl className="grid grid-cols-1 gap-y-2 text-sm">
        {stats.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-2 border-b border-border pb-1">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="font-medium text-foreground">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
