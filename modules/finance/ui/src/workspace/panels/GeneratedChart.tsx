import { useQueries } from '@tanstack/react-query';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { API_BASE_URL } from '@/config/api';
import { HISTORY_METRICS, PRICE_RANGES, SERIES_COLORS, formatValue, type FieldFormat } from '../generated';

interface Props {
  kind: 'price' | 'fundamental';
  symbols: string[];
  range: keyof typeof PRICE_RANGES;
  metric?: string;
  period: 'annual' | 'quarter';
  caption?: string;
}

type Point = Record<string, number | string>;

async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/** Price history; with several tickers, each is rebased to its % return so they compare. */
function priceSeries(rows: { date?: string; close?: number }[], days: number, rebase: boolean) {
  // Oldest first, whatever order the backend cache returns.
  const bars = rows
    .filter((r) => typeof r.close === 'number' && r.date)
    .sort((a, b) => String(a.date).localeCompare(String(b.date)))
    .slice(-days - 1);
  const first = bars[0]?.close ?? 0;
  return bars.map((b) => ({
    x: String(b.date).slice(0, 10),
    v: rebase && first ? ((b.close! - first) / first) * 100 : b.close!,
  }));
}

function historySeries(rows: Record<string, unknown>[], metric: string, period: string) {
  const m = HISTORY_METRICS[metric];
  return [...rows]
    .reverse()
    .map((r) => {
      const raw = r[m.field];
      const year = String(r.fiscalYear ?? r.calendarYear ?? String(r.date ?? '').slice(0, 4));
      const x = period === 'quarter' ? `${String(r.period ?? '')} ${year}`.trim() : year;
      const v = typeof raw === 'number' ? (m.fraction ? raw * 100 : raw) : null;
      return { x, v };
    })
    .filter((p): p is { x: string; v: number } => p.v !== null);
}

/** A chart the AI composed. It names tickers and a measure; the numbers come from the backend. */
export function GeneratedChart({ kind, symbols, range, metric, period, caption }: Props) {
  const isPrice = kind === 'price';
  const m = metric ? HISTORY_METRICS[metric] : undefined;
  const limit = period === 'quarter' ? 12 : 8;

  const results = useQueries({
    queries: symbols.map((s) => ({
      queryKey: ['ws-gen-chart', kind, s, metric, period],
      queryFn: () =>
        getJson(
          isPrice
            ? `${API_BASE_URL}/api/stock/${encodeURIComponent(s)}/chart?timeframe=1day&limit=1300`
            : `${API_BASE_URL}/api/stock/${encodeURIComponent(s)}/financials/${m!.source}?period=${period}&limit=${limit}`,
        ),
      staleTime: 10 * 60 * 1000,
    })),
  });

  if (results.some((r) => r.isLoading)) {
    return <div className="flex h-full items-center justify-center text-sm text-[var(--chat-faint)]">Loading data...</div>;
  }

  const rebase = isPrice && symbols.length > 1;
  const format: FieldFormat = isPrice ? (rebase ? 'chg' : 'price') : m!.format;
  const merged = new Map<string, Point>();
  const missing: string[] = [];
  symbols.forEach((s, i) => {
    const data = results[i].data;
    if (!Array.isArray(data) || !data.length) {
      missing.push(s);
      return;
    }
    const series = isPrice
      ? priceSeries(data as { date?: string; close?: number }[], PRICE_RANGES[range], rebase)
      : historySeries(data as Record<string, unknown>[], metric!, period);
    for (const p of series) {
      const row = merged.get(p.x) ?? { x: p.x };
      row[s] = p.v;
      merged.set(p.x, row);
    }
  });
  const points = [...merged.values()].sort((a, b) => String(a.x).localeCompare(String(b.x)));
  const shown = symbols.filter((s) => !missing.includes(s));

  if (!points.length) {
    return (
      <div className="flex h-full items-center justify-center px-4 text-center text-sm text-[var(--chat-faint)]">
        No data came back for {symbols.join(', ')}.
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col px-4 pb-3 pt-3">
      {/* Text tones from the Intelligence chat: --chat-muted, --chat-faint */}
      <p className="mb-2 text-[0.75rem] text-[var(--chat-muted)]">
        {isPrice ? (rebase ? `Return over ${range}, %` : `Price, ${range}`) : `${m!.label}, ${period === 'quarter' ? 'quarterly' : 'annual'}`}
        {missing.length > 0 && <span className="text-[var(--chat-faint)]"> (no data for {missing.join(', ')})</span>}
      </p>
      <div className="min-h-0 flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--chat-border)" vertical={false} />
            <XAxis dataKey="x" tick={{ fill: 'var(--chat-faint)', fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={24} />
            <YAxis
              tick={{ fill: 'var(--chat-faint)', fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              width={56}
              // Fit the axis to the data instead of starting at zero.
              domain={['auto', 'auto']}
              tickFormatter={(v: number) => formatValue(v, format)}
            />
            <Tooltip
              contentStyle={{ background: 'var(--chat-surface-up)', border: '1px solid var(--chat-border)', borderRadius: 10, fontSize: 12 }}
              labelStyle={{ color: 'var(--chat-muted)' }}
              formatter={(v: number) => formatValue(v, format)}
            />
            {shown.length > 1 && <Legend wrapperStyle={{ fontSize: 11, color: 'var(--chat-muted)' }} />}
            {shown.map((s, i) => (
              <Line
                key={s}
                type="monotone"
                dataKey={s}
                stroke={SERIES_COLORS[i % SERIES_COLORS.length]}
                strokeWidth={1.75}
                dot={!isPrice}
                isAnimationActive={false}
                connectNulls
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      {caption && <p className="mt-2 text-[0.75rem] leading-relaxed text-[var(--chat-muted)]">{caption}</p>}
    </div>
  );
}
