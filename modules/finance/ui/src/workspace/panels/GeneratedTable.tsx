import { useQueries } from '@tanstack/react-query';
import { API_BASE_URL } from '@/config/api';
import { cn } from '@/lib/utils';
import { STOCK_FIELDS, formatValue } from '../generated';

type Detail = Record<string, unknown>;

function useDetails(symbols: string[]) {
  return useQueries({
    queries: symbols.map((s) => ({
      queryKey: ['stock-detail', s],
      queryFn: async (): Promise<Detail | null> => {
        const res = await fetch(`${API_BASE_URL}/api/stock/${encodeURIComponent(s)}`);
        return res.ok ? ((await res.json()) as Detail) : null;
      },
      staleTime: 60 * 1000,
    })),
  });
}

/** Gains in --positive, losses in --negative (index.css). */
function tone(field: string, v: unknown): string {
  if (STOCK_FIELDS[field]?.format !== 'chg' || typeof v !== 'number') return '';
  return v > 0 ? 'text-positive' : v < 0 ? 'text-negative' : '';
}

/** A comparison table the AI composed: it picks tickers and columns; values come from the backend. */
export function GeneratedTable({ symbols, fields, caption }: { symbols: string[]; fields: string[]; caption?: string }) {
  const results = useDetails(symbols);
  return (
    <div className="overflow-x-auto px-4 pb-3 pt-2">
      <table className="w-full text-[0.8125rem]">
        <thead>
          <tr className="text-[0.7rem] text-[var(--chat-faint)]">
            <th className="py-2 pr-3 text-left font-medium">Ticker</th>
            {fields.map((f) => (
              <th key={f} className="whitespace-nowrap py-2 pl-3 text-right font-medium">
                {STOCK_FIELDS[f]?.label ?? f}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {symbols.map((s, i) => {
            const d = results[i].data;
            return (
              <tr key={s} className="border-t border-[var(--chat-border)]">
                <td className="py-2 pr-3 text-left font-medium text-[var(--chat-text)]">{s}</td>
                {fields.map((f) => (
                  <td key={f} className={cn('whitespace-nowrap py-2 pl-3 text-right tabular-nums text-[var(--chat-muted)]', tone(f, d?.[f]))}>
                    {results[i].isLoading ? '...' : formatValue(d?.[f], STOCK_FIELDS[f]?.format ?? 'ratio')}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      {caption && <p className="mt-2 text-[0.75rem] leading-relaxed text-[var(--chat-muted)]">{caption}</p>}
    </div>
  );
}

/** Number tiles for one ticker, chosen by the AI. */
export function MetricTiles({ symbol, fields, caption }: { symbol: string; fields: string[]; caption?: string }) {
  const [r] = useDetails([symbol]);
  const d = r.data;
  return (
    <div className="px-4 pb-4 pt-3">
      <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
        {fields.map((f) => (
          <div key={f} className="min-w-0">
            <p className="text-[0.65rem] uppercase tracking-[0.1em] text-[var(--chat-faint)]">{STOCK_FIELDS[f]?.label ?? f}</p>
            <p className={cn('mt-1 text-xl font-semibold tabular-nums text-[var(--chat-text)]', tone(f, d?.[f]))}>
              {r.isLoading ? '...' : formatValue(d?.[f], STOCK_FIELDS[f]?.format ?? 'ratio')}
            </p>
          </div>
        ))}
      </div>
      {caption && <p className="mt-3 text-[0.75rem] leading-relaxed text-[var(--chat-muted)]">{caption}</p>}
    </div>
  );
}
