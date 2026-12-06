/**
 * Catalog for modules the AI composes itself (chart, table, number tiles).
 *
 * The AI only describes what to show: which tickers, which fields, which
 * period. The page fetches every number from the finance backend, so a
 * generated module can never show a figure the AI made up. The same lists
 * live in the backend's services/chat/ui_tools.py, which checks the AI's
 * calls against them; keep the two in sync.
 */
import { z } from 'zod';
import { SymbolSchema } from './spec';

/** 'chg' is a signed change (+3.1%); 'pct' a level such as a margin (64.0%). */
export type FieldFormat = 'price' | 'pct' | 'chg' | 'ratio' | 'cap' | 'money';

/** Fields of /api/stock/{ticker}, for tables and number tiles. */
export const STOCK_FIELDS: Record<string, { label: string; format: FieldFormat }> = {
  price: { label: 'Price', format: 'price' },
  change1D: { label: '1D', format: 'chg' },
  change1W: { label: '1W', format: 'chg' },
  change1M: { label: '1M', format: 'chg' },
  changeYTD: { label: 'YTD', format: 'chg' },
  change1Y: { label: '1Y', format: 'chg' },
  change5Y: { label: '5Y', format: 'chg' },
  marketCap: { label: 'Market cap', format: 'cap' },
  peRatio: { label: 'P/E', format: 'ratio' },
  eps: { label: 'EPS', format: 'price' },
  dividendYield: { label: 'Div. yield', format: 'pct' },
  beta: { label: 'Beta', format: 'ratio' },
  grossMargin: { label: 'Gross margin', format: 'pct' },
  netProfitMargin: { label: 'Net margin', format: 'pct' },
  roe: { label: 'ROE', format: 'pct' },
  debtToEquity: { label: 'Debt/equity', format: 'ratio' },
  revenue: { label: 'Revenue', format: 'money' },
  high1Y: { label: '1Y high', format: 'price' },
  low1Y: { label: '1Y low', format: 'price' },
};

/**
 * Statement and ratio history for fundamental charts:
 * which backend endpoint, which field, and whether FMP gives it as a fraction.
 */
export const HISTORY_METRICS: Record<
  string,
  { label: string; source: 'income' | 'ratios'; field: string; format: FieldFormat; fraction?: boolean }
> = {
  revenue: { label: 'Revenue', source: 'income', field: 'revenue', format: 'money' },
  gross_profit: { label: 'Gross profit', source: 'income', field: 'grossProfit', format: 'money' },
  operating_income: { label: 'Operating income', source: 'income', field: 'operatingIncome', format: 'money' },
  net_income: { label: 'Net income', source: 'income', field: 'netIncome', format: 'money' },
  eps: { label: 'EPS', source: 'income', field: 'eps', format: 'price' },
  gross_margin: { label: 'Gross margin', source: 'ratios', field: 'grossProfitMargin', format: 'pct', fraction: true },
  operating_margin: { label: 'Operating margin', source: 'ratios', field: 'operatingProfitMargin', format: 'pct', fraction: true },
  net_margin: { label: 'Net margin', source: 'ratios', field: 'netProfitMargin', format: 'pct', fraction: true },
  pe: { label: 'P/E', source: 'ratios', field: 'priceToEarningsRatio', format: 'ratio' },
  ps: { label: 'P/S', source: 'ratios', field: 'priceToSalesRatio', format: 'ratio' },
  debt_to_equity: { label: 'Debt/equity', source: 'ratios', field: 'debtToEquityRatio', format: 'ratio' },
};

export const PRICE_RANGES = { '1M': 21, '3M': 63, '6M': 126, '1Y': 252, '3Y': 756, '5Y': 1260 } as const;

const symbols = (max: number) => z.array(SymbolSchema).min(1).max(max);

export const ChartPropsSchema = z
  .object({
    kind: z.enum(['price', 'fundamental']),
    symbols: symbols(5),
    range: z.enum(Object.keys(PRICE_RANGES) as [keyof typeof PRICE_RANGES, ...(keyof typeof PRICE_RANGES)[]]).default('1Y'),
    metric: z.enum(Object.keys(HISTORY_METRICS) as [string, ...string[]]).optional(),
    period: z.enum(['annual', 'quarter']).default('annual'),
    caption: z.string().max(300).optional(),
  })
  .passthrough()
  .refine((p) => p.kind === 'price' || !!p.metric, { message: 'A fundamental chart needs a metric' });

const fieldList = (max: number) =>
  z.array(z.enum(Object.keys(STOCK_FIELDS) as [string, ...string[]])).min(1).max(max);

export const TablePropsSchema = z
  .object({ symbols: symbols(15), fields: fieldList(8), caption: z.string().max(300).optional() })
  .passthrough();

export const MetricsPropsSchema = z
  .object({ symbol: SymbolSchema, fields: fieldList(8), caption: z.string().max(300).optional() })
  .passthrough();

export function formatValue(v: unknown, format: FieldFormat): string {
  if (typeof v !== 'number' || !Number.isFinite(v)) return '-';
  switch (format) {
    case 'chg':
      return `${v > 0 ? '+' : ''}${v.toFixed(1)}%`;
    case 'pct':
      return `${v.toFixed(1)}%`;
    case 'cap':
    case 'money': {
      const a = Math.abs(v);
      const s = v < 0 ? '-' : '';
      if (a >= 1e12) return `${s}${(a / 1e12).toFixed(2)}T`;
      if (a >= 1e9) return `${s}${(a / 1e9).toFixed(1)}B`;
      if (a >= 1e6) return `${s}${(a / 1e6).toFixed(0)}M`;
      return v.toFixed(0);
    }
    case 'ratio':
      // FMP writes 0 where a ratio does not exist (no earnings, for example).
      return v === 0 ? '-' : v.toFixed(1);
    default:
      return v.toFixed(2);
  }
}

/**
 * Series colours from index.css. Green and red are left out on purpose:
 * they mean gain and loss, so a series must never borrow them.
 */
export const SERIES_COLORS = [
  'hsl(var(--accent-blue-text))',
  'hsl(var(--chart-3))',
  'hsl(var(--accent-purple-text))',
  'hsl(var(--accent-cyan-text))',
  'hsl(var(--chart-4))',
];
