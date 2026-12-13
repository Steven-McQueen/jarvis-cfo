import type { StockDataPoint } from '@/hooks/useStockChart';
import type { StockChartSample } from '@/components/charts/StockChart';
import { AMD_CANDLES, NVDA_CANDLES, type Candle } from './sampleData';
import { tradingDay } from './PerformanceChart';

// Bundled sample bars in the shape the real StockChart module reads, for the Welcome page.
// Windows are counted in trading days back from the last sample day.
const DAYS = { '1M': 21, '6M': 126, '1Y': 252, YTD: 226 } as const;
const RANGES = ['1M', '6M', '1Y', 'YTD'] as const;

function bars(candles: Candle[], days: number): StockDataPoint[] {
  const slice = candles.slice(-days);
  return slice.map((c, i) => {
    const d = tradingDay(slice.length - 1 - i);
    return {
      timestamp: d.getTime(),
      date: d.toISOString(),
      open: c.o,
      high: c.h,
      low: c.l,
      close: c.c,
      volume: c.v * 1e6,
      price: c.c,
    };
  });
}

/** Sample mode for StockChart: NVDA as the main series, AMD as the compared one, both as rebased returns. */
export const NVDA_VS_AMD: StockChartSample = {
  ranges: [...RANGES],
  primary: (r) => bars(NVDA_CANDLES, DAYS[r as keyof typeof DAYS] ?? 252),
  compare: { symbol: 'AMD', bars: (r) => bars(AMD_CANDLES, DAYS[r as keyof typeof DAYS] ?? 252) },
};
