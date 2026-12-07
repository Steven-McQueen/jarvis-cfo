import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { API_BASE_URL } from '@/config/api';
import { cn } from '@/lib/utils';
import { formatValue } from './generated';

/*
 * The ticker box beside a report: price, change over the chosen range, a
 * small price line and a few key figures. Every number comes from the
 * finance backend (/api/stock/{ticker} and its /chart), never from the AI.
 * Tokens: --chat-border, --chat-surface-up, --chat-muted, --chat-faint and
 * --chat-text from index.css; gains and losses in --positive and --negative.
 */

interface Detail {
  ticker?: string;
  name?: string;
  price?: number;
  change1D?: number;
  change1M?: number;
  change1Y?: number;
  change5Y?: number;
  peRatio?: number;
  grossMargin?: number;
  marketCap?: number;
  beta?: number;
}

const RANGES = { '1M': 22, '6M': 127, '1Y': 253, '5Y': 1261 } as const;
type Range = keyof typeof RANGES;
const CHANGE_FIELD: Record<Range, keyof Detail | null> = { '1M': 'change1M', '6M': null, '1Y': 'change1Y', '5Y': 'change5Y' };

function Sparkline({ closes, up }: { closes: number[]; up: boolean }) {
  if (closes.length < 2) return <div className="h-16" />;
  const min = Math.min(...closes);
  const max = Math.max(...closes);
  const span = max - min || 1;
  const pts = closes.map((c, i) => `${(i / (closes.length - 1)) * 300},${62 - ((c - min) / span) * 56}`).join(' ');
  return (
    <svg viewBox="0 0 300 64" preserveAspectRatio="none" className="h-16 w-full" aria-hidden>
      <polyline
        points={pts}
        fill="none"
        strokeWidth={1.6}
        vectorEffect="non-scaling-stroke"
        // The line is neutral ink; only the change figure carries gain or loss colour.
        style={{ stroke: up ? 'var(--chat-text)' : 'var(--chat-muted)' }}
      />
    </svg>
  );
}

export function StockBox({ symbol }: { symbol: string }) {
  const [range, setRange] = useState<Range>('1Y');
  const detail = useQuery({
    queryKey: ['stock-detail', symbol],
    queryFn: async (): Promise<Detail | null> => {
      const res = await fetch(`${API_BASE_URL}/api/stock/${encodeURIComponent(symbol)}`);
      return res.ok ? ((await res.json()) as Detail) : null;
    },
    staleTime: 60 * 1000,
  });
  const chart = useQuery({
    queryKey: ['ws-stockbox-chart', symbol],
    queryFn: async (): Promise<{ date?: string; close?: number }[]> => {
      const res = await fetch(`${API_BASE_URL}/api/stock/${encodeURIComponent(symbol)}/chart?timeframe=1day&limit=1300`);
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    },
    staleTime: 10 * 60 * 1000,
  });

  const d = detail.data;
  const closes = (chart.data ?? [])
    .filter((r) => typeof r.close === 'number')
    .sort((a, b) => String(a.date ?? '').localeCompare(String(b.date ?? '')))
    .slice(-RANGES[range])
    .map((r) => r.close as number);
  const field = CHANGE_FIELD[range];
  const fromDetail = field && typeof d?.[field] === 'number' ? (d[field] as number) : null;
  const fromChart = closes.length > 1 ? ((closes[closes.length - 1] - closes[0]) / closes[0]) * 100 : null;
  const change = fromDetail ?? fromChart;

  const stats: [string, string][] = [
    ['P/E', formatValue(d?.peRatio, 'ratio')],
    ['Gross margin', formatValue(d?.grossMargin, 'pct')],
    ['Market cap', formatValue(d?.marketCap, 'cap')],
    ['Beta', formatValue(d?.beta, 'ratio')],
  ].filter(([, v]) => v !== '-') as [string, string][];

  return (
    <section aria-label={`${symbol} quote`} className="rounded-xl border border-[var(--chat-border)] px-4 pb-3 pt-4">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[0.9rem] font-medium text-[var(--chat-text)]">{symbol}</span>
        {d?.name && <span className="truncate text-[0.8125rem] text-[var(--chat-faint)]">{d.name}</span>}
      </div>
      <p className="mt-1 text-[1.75rem] leading-tight tabular-nums text-[var(--chat-text)]">
        {detail.isLoading ? 'Loading' : formatValue(d?.price, 'price')}
      </p>
      <p
        className={cn(
          'text-[0.8125rem] tabular-nums',
          change === null ? 'text-[var(--chat-faint)]' : change >= 0 ? 'text-positive' : 'text-negative',
        )}
      >
        {change !== null
          ? `${formatValue(change, 'chg')} over ${range}`
          : detail.isLoading || chart.isLoading
            ? 'Loading'
            : 'No change data'}
      </p>
      <div className="mt-3 flex gap-1" role="tablist" aria-label="Range">
        {(Object.keys(RANGES) as Range[]).map((r) => (
          <button
            key={r}
            type="button"
            role="tab"
            aria-selected={r === range}
            onClick={() => setRange(r)}
            className={cn(
              'rounded-md px-2 py-0.5 text-[0.75rem] transition-colors',
              r === range
                ? 'bg-[var(--chat-surface-up)] text-[var(--chat-text)]'
                : 'text-[var(--chat-muted)] hover:text-[var(--chat-text)]',
            )}
          >
            {r}
          </button>
        ))}
      </div>
      <div className="mt-2">
        <Sparkline closes={closes} up={(change ?? 0) >= 0} />
      </div>
      <dl className="mt-2 text-[0.8125rem]">
        {stats.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-2 border-t border-[var(--chat-border)] py-1.5">
            <dt className="text-[var(--chat-faint)]">{k}</dt>
            <dd className="tabular-nums text-[var(--chat-text)]">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
