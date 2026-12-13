// Deterministic sample data for the Welcome demo. Not real market data.
export const RANGES = [
  { key: '1M', n: 22 },
  { key: '3M', n: 64 },
  { key: '6M', n: 126 },
  { key: '1Y', n: 252 },
] as const;
export type Range = (typeof RANGES)[number];

function lcg(seed: number) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296) - 0.5;
}

function shaped(seed: number, n: number, knots: [number, number][], noise: number): number[] {
  const rnd = lcg(seed);
  const raw = Array.from({ length: n }, () => rnd());
  const sm = raw.map((_, i) => {
    let t = 0, c = 0;
    for (let k = -4; k <= 4; k++) { const j = i + k; if (j >= 0 && j < n) { t += raw[j]; c++; } }
    return t / c;
  });
  return Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    let k = 0;
    while (k < knots.length - 2 && t > knots[k + 1][0]) k++;
    const [t0, v0] = knots[k], [t1, v1] = knots[k + 1];
    const f = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
    const e = (1 - Math.cos(f * Math.PI)) / 2;
    return (v0 + (v1 - v0) * e) * (1 + sm[i] * noise);
  });
}

export const N = 252;
const NV = shaped(7, N, [[0, 100], [0.12, 112], [0.3, 150], [0.45, 158], [0.6, 172], [0.78, 196], [0.88, 178], [1, 168]], 0.34);
const AM = shaped(19, N, [[0, 100], [0.2, 108], [0.4, 126], [0.55, 120], [0.75, 141], [0.9, 150], [1, 146]], 0.3);

export interface Candle { o: number; h: number; l: number; c: number; v: number }
function candles(t: number[], scale: number, seed: number): Candle[] {
  const rnd = lcg(seed);
  const out: Candle[] = [];
  let prev = t[0] * scale;
  for (let i = 0; i < t.length; i++) {
    const c = t[i] * scale * (1 + rnd() * 0.035);
    const o = prev * (1 + rnd() * 0.012);
    const h = Math.max(o, c) * (1 + Math.abs(rnd()) * 0.022);
    const l = Math.min(o, c) * (1 - Math.abs(rnd()) * 0.022);
    const v = 120 + (Math.abs(c - o) / c) * 5200 + (0.5 + rnd()) * 90;
    out.push({ o, h, l, c, v });
    prev = c;
  }
  return out;
}
export const NVDA_CANDLES = candles(NV, 0.9, 41);
export const AMD_CANDLES = candles(AM, 1.5, 53);

/** Weighted moving average over closes. */
export function wma(c: number[], period: number): (number | null)[] {
  const den = (period * (period + 1)) / 2;
  return c.map((_, i) => {
    if (i < period - 1) return null;
    let s = 0;
    for (let k = 0; k < period; k++) s += c[i - period + 1 + k] * (k + 1);
    return s / den;
  });
}

export function stats(closes: number[]) {
  const ret = closes[closes.length - 1] / closes[0] - 1;
  const steps = closes.slice(1).map((v, i) => Math.log(v / closes[i]));
  const mean = steps.reduce((x, y) => x + y, 0) / steps.length;
  const sd = Math.sqrt(steps.reduce((x, y) => x + (y - mean) ** 2, 0) / steps.length);
  let peak = closes[0], dd = 0;
  for (const v of closes) { peak = Math.max(peak, v); dd = Math.min(dd, v / peak - 1); }
  return { ret, vol: sd * Math.sqrt(252), dd };
}

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Trading-day calendar ending on the last sample day, skipping weekends. */
const LAST_DAY = new Date(2026, 10, 27);
export function tradingDay(fromEnd: number) {
  const d = new Date(LAST_DAY);
  let left = fromEnd;
  while (left > 0) {
    d.setDate(d.getDate() - 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) left -= 1;
  }
  return d;
}
export const fmtDate = (d: Date) => `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
