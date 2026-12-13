// Numbers behind the welcome page's report replay, computed from the same
// deterministic sample candles the rest of the welcome page uses. Every figure
// the replay shows comes from here, so the answer, the charts, the tiles and
// the table always agree. Sample data, not market data.
import type { StockChartSample } from '@/components/charts/StockChart';
import type { StockDataPoint, TimeRange } from '@/hooks/useStockChart';
import { SERIES_COLORS } from '@/workspace/generated';
import { AMD_CANDLES, MONTHS, NVDA_CANDLES, tradingDay } from '../sampleData';

export type Ticker = 'NVDA' | 'AMD';
export const TICKERS: Ticker[] = ['NVDA', 'AMD'];
/** Each ticker's line colour: the Workspace's series colours, never green or red. */
export const SERIES: Record<Ticker, string> = { NVDA: SERIES_COLORS[0], AMD: SERIES_COLORS[1] };

/** The three trading days the refresh finds when the report is opened again. */
const LATER_STEPS: Record<Ticker, number[]> = { NVDA: [-0.021, -0.016, -0.005], AMD: [-0.012, -0.009, -0.002] };

/** Closes for both tickers; after the refresh, three more days are appended. */
export function closes(t: Ticker, refreshed: boolean): number[] {
  const base = (t === 'NVDA' ? NVDA_CANDLES : AMD_CANDLES).map((c) => c.c);
  if (!refreshed) return base;
  const out = [...base];
  for (const s of LATER_STEPS[t]) out.push(out[out.length - 1] * (1 + s));
  return out;
}

/** Daily volume in shares, scaled from the sample candles (NVDA, for the bars under the chart). */
export function volumes(refreshed: boolean): number[] {
  const v = NVDA_CANDLES.map((c) => c.v * 1.1e5);
  return refreshed ? [...v, v[v.length - 1] * 1.3, v[v.length - 2] * 1.1, v[v.length - 3]] : v;
}

/** Trading days after the last sample day (Friday, November 27), skipping weekends. */
function tradingDayAfter(n: number): Date {
  const d = tradingDay(0);
  let left = n;
  while (left > 0) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) left -= 1;
  }
  return d;
}

/** The date of a trading day counted back from the last one shown (three days later after the refresh). */
function dayDate(fromEnd: number, refreshed: boolean): Date {
  return refreshed ? (fromEnd < 3 ? tradingDayAfter(3 - fromEnd) : tradingDay(fromEnd - 3)) : tradingDay(fromEnd);
}

export function dayLabel(fromEnd: number, refreshed: boolean, withYear = false): string {
  const d = dayDate(fromEnd, refreshed);
  return withYear ? `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}` : `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/** Bars in the shape the app's price chart reads (useStockChart), for its sample mode. */
function chartBars(t: Ticker, days: number, refreshed: boolean): StockDataPoint[] {
  const c = closes(t, refreshed).slice(-days - 1);
  const v = volumes(refreshed).slice(-days - 1);
  return c.map((close, i) => {
    const d = dayDate(c.length - 1 - i, refreshed);
    const open = i ? c[i - 1] : close;
    return {
      timestamp: d.getTime(),
      date: d.toISOString(),
      open,
      high: Math.max(open, close) * 1.008,
      low: Math.min(open, close) * 0.992,
      close,
      volume: v[i] ?? v[v.length - 1],
      price: close,
    };
  });
}

const CHART_DAYS: Partial<Record<TimeRange, number>> = { '1M': 22, '6M': 126, YTD: 230, '1Y': 251 };

/** The app's price chart in compare mode: NVDA and AMD as returns rebased to 0%, in the series colours. */
export function returnChartSample(refreshed: boolean): StockChartSample {
  return {
    ranges: ['1M', '6M', 'YTD', '1Y'],
    primary: (r) => chartBars('NVDA', CHART_DAYS[r] ?? 251, refreshed),
    compare: { symbol: 'AMD', bars: (r) => chartBars('AMD', CHART_DAYS[r] ?? 251, refreshed) },
    colors: [SERIES.NVDA, SERIES.AMD],
  };
}

export const RETURN_RANGES = [
  { key: '1M', n: 22 },
  { key: '3M', n: 64 },
  { key: '6M', n: 126 },
  { key: 'YTD', n: 230 },
  { key: '1Y', n: 252 },
] as const;
export type RangeKey = (typeof RETURN_RANGES)[number]['key'];

export interface ReturnPoint {
  i: number;
  label: string;
  NVDA: number;
  AMD: number;
  volume: number;
}

/** Both tickers rebased to 0% at the start of the range: the chart's Statistics view. */
export function returnSeries(range: RangeKey, refreshed: boolean): ReturnPoint[] {
  const n = RETURN_RANGES.find((r) => r.key === range)!.n;
  const a = closes('NVDA', refreshed).slice(-n - 1);
  const b = closes('AMD', refreshed).slice(-n - 1);
  const v = volumes(refreshed).slice(-n - 1);
  return a.map((_, i) => ({
    i,
    label: dayLabel(a.length - 1 - i, refreshed),
    NVDA: (a[i] / a[0] - 1) * 100,
    AMD: (b[i] / b[0] - 1) * 100,
    volume: v[i],
  }));
}

export interface RiskStats {
  ret: number;
  vol: number;
  maxDrawdown: number;
  perRisk: number;
  last: number;
  dayChange: number;
}

/** Return, annualised volatility, deepest fall from a peak and return per unit of risk, over the last year. */
export function riskStats(t: Ticker, refreshed: boolean): RiskStats {
  const c = closes(t, refreshed).slice(-253);
  const steps = c.slice(1).map((v, i) => Math.log(v / c[i]));
  const mean = steps.reduce((x, y) => x + y, 0) / steps.length;
  const vol = Math.sqrt(steps.reduce((x, y) => x + (y - mean) ** 2, 0) / steps.length) * Math.sqrt(252) * 100;
  let peak = c[0];
  let dd = 0;
  for (const v of c) {
    peak = Math.max(peak, v);
    dd = Math.min(dd, v / peak - 1);
  }
  const ret = (c[c.length - 1] / c[0] - 1) * 100;
  return { ret, vol, maxDrawdown: dd * 100, perRisk: ret / vol, last: c[c.length - 1], dayChange: (c[c.length - 1] / c[c.length - 2] - 1) * 100 };
}

/** Distance below the running peak, in %, for both tickers over the last year. */
export function drawdownSeries(refreshed: boolean) {
  const a = closes('NVDA', refreshed).slice(-253);
  const b = closes('AMD', refreshed).slice(-253);
  let pa = a[0];
  let pb = b[0];
  return a.map((_, i) => {
    pa = Math.max(pa, a[i]);
    pb = Math.max(pb, b[i]);
    return { i, label: dayLabel(a.length - 1 - i, refreshed), NVDA: (a[i] / pa - 1) * 100, AMD: (b[i] / pb - 1) * 100 };
  });
}

/** Annualised volatility over the trailing 21 trading days, in %. */
export function volatilitySeries(refreshed: boolean) {
  const win = 21;
  const roll = (c: number[]) =>
    c.map((_, i) => {
      if (i < win) return null;
      const s = c.slice(i - win, i + 1);
      const r = s.slice(1).map((v, k) => Math.log(v / s[k]));
      const m = r.reduce((x, y) => x + y, 0) / r.length;
      return Math.sqrt(r.reduce((x, y) => x + (y - m) ** 2, 0) / r.length) * Math.sqrt(252) * 100;
    });
  const a = closes('NVDA', refreshed).slice(-253);
  const b = closes('AMD', refreshed).slice(-253);
  const ra = roll(a);
  const rb = roll(b);
  return a
    .map((_, i) => ({ i, label: dayLabel(a.length - 1 - i, refreshed), NVDA: ra[i], AMD: rb[i] }))
    .filter((p): p is { i: number; label: string; NVDA: number; AMD: number } => p.NVDA !== null && p.AMD !== null);
}

/** Quarterly results from the 10-Q; the last quarter is the analysts' estimate. */
export const QUARTERS = [
  { q: "Q3 '25", NVDA: { rev: 30.0, gm: 75.1 }, AMD: { rev: 7.4, gm: 53.1 } },
  { q: "Q4 '25", NVDA: { rev: 35.1, gm: 74.6 }, AMD: { rev: 7.7, gm: 53.6 } },
  { q: "Q1 '26", NVDA: { rev: 39.3, gm: 73.0 }, AMD: { rev: 8.1, gm: 53.9 } },
  { q: "Q2 '26", NVDA: { rev: 44.1, gm: 72.4 }, AMD: { rev: 8.9, gm: 54.2 } },
  { q: "Q3 '26E", NVDA: { rev: 46.7, gm: 72.0 }, AMD: { rev: 9.3, gm: 54.5 } },
];

/** Quote and ratio fields for the comparison table, in the order the agent asked for them. */
export const FUNDAMENTALS: Record<Ticker, { marketCap: number; pe: number; grossMargin: number; netMargin: number; roe: number }> = {
  NVDA: { marketCap: 3.86e12, pe: 31.2, grossMargin: 72.4, netMargin: 55.8, roe: 91.9 },
  AMD: { marketCap: 3.62e11, pe: 29.8, grossMargin: 54.2, netMargin: 9.8, roe: 6.1 },
};

/** The same number formats the Workspace's generated modules use (workspace/generated.ts). */
export function money(v: number): string {
  if (v >= 1e12) return `${(v / 1e12).toFixed(2)}T`;
  if (v >= 1e9) return `${(v / 1e9).toFixed(1)}B`;
  return `${(v / 1e6).toFixed(0)}M`;
}
export const chg = (v: number, digits = 1) => `${v > 0 ? '+' : ''}${v.toFixed(digits)}%`;
