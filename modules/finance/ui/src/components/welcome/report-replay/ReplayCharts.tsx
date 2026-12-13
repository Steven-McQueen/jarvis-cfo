/*
 * The charts in the welcome replay.
 *
 * ReturnChart is the app's price chart module itself (components/charts/
 * StockChart) in its sample mode, comparing NVDA and AMD as returns rebased
 * to 0%. The smaller charts (drawdown, volatility, revenue, gross margin) are
 * drawn on the same dotted surface with the same grid and ticks, so the key
 * numbers read as one family with the price chart.
 * Series colours are the Workspace's (SERIES_COLORS): never green or red,
 * which mean gain and loss.
 */
import { memo, useMemo } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { StockChart } from '@/components/charts/StockChart';
import { cn } from '@/lib/utils';
import { QUARTERS, SERIES, TICKERS, drawdownSeries, returnChartSample, volatilitySeries, type Ticker } from './replayData';

/* Axis and grid tones from index.css: --muted-foreground, --border */
const TICK = { fontSize: 10, fill: 'hsl(var(--muted-foreground))' };
const GRID = { strokeDasharray: '3 3', stroke: 'hsl(var(--border))', strokeOpacity: 0.5, vertical: false } as const;

/** StockChart's chart surface: the card colour with a dotted grid. */
function Surface({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div
      className={cn('relative rounded-xl border border-border/70 p-3', className)}
      style={{
        backgroundColor: 'hsl(var(--card))',
        backgroundImage: 'radial-gradient(hsl(var(--border)) 1px, transparent 1px)',
        backgroundSize: '18px 18px',
        backgroundPosition: '-9px -9px',
      }}
    >
      {children}
    </div>
  );
}

export function SeriesKey({ className }: { className?: string }) {
  return (
    <span className={cn('flex items-center gap-3 text-[11px] text-muted-foreground', className)}>
      {TICKERS.map((t) => (
        <span key={t} className="flex items-center gap-1.5">
          <i className="h-[3px] w-3.5 rounded-full" style={{ background: SERIES[t] }} />
          {t}
        </span>
      ))}
    </span>
  );
}

type TipRow = { dataKey?: string | number; value?: number | string | (number | string)[] };
function Tip({ active, payload, label, fmt }: { active?: boolean; payload?: TipRow[]; label?: string; fmt: (v: number) => string }) {
  if (!active || !payload?.length) return null;
  const rows = payload.filter((p) => p.dataKey === 'NVDA' || p.dataKey === 'AMD');
  if (!rows.length) return null;
  return (
    // Tooltip surface from index.css: --tooltip-bg, --border
    <div className="rounded-lg border border-border px-3 py-2 text-xs shadow-sm" style={{ background: 'hsl(var(--tooltip-bg))' }}>
      <p className="mb-1 text-dim">{label}</p>
      {rows.map((r) => (
        <p key={String(r.dataKey)} className="flex items-center justify-between gap-4 tabular-nums">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <i className="h-1.5 w-1.5 rounded-full" style={{ background: SERIES[r.dataKey as Ticker] }} />
            {r.dataKey}
          </span>
          <span className="font-medium text-foreground">{fmt(Number(r.value))}</span>
        </p>
      ))}
    </div>
  );
}

/** Values past the drawing point are left out, so a line draws in from the left on fixed axes. */
function reveal<P extends { NVDA: number; AMD: number }>(points: P[], progress: number) {
  const cut = Math.max(1, Math.round((points.length - 1) * progress));
  return points.map((p, i) => (i <= cut ? p : { ...p, NVDA: undefined, AMD: undefined }));
}

/** A rounded axis: about four steps of 1, 2, 2.5 or 5 times a power of ten, so ticks read cleanly. */
function niceAxis(lo: number, hi: number, steps = 4): { domain: [number, number]; ticks: number[] } {
  const raw = (hi - lo || 1) / steps;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const unit = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((u) => u >= raw) ?? 10 * mag;
  const a = Math.floor(lo / unit) * unit;
  const b = Math.ceil(hi / unit) * unit;
  const ticks: number[] = [];
  for (let v = a; v <= b + unit / 2; v += unit) ticks.push(+v.toFixed(6));
  return { domain: [a, b], ticks };
}

function axisOf(points: { NVDA: number; AMD: number }[], floor?: number, ceil?: number) {
  const vals = points.flatMap((p) => [p.NVDA, p.AMD]);
  return niceAxis(floor ?? Math.min(...vals), ceil ?? Math.max(...vals));
}


/* ── The price chart module ── */

/**
 * The app's own price chart (StockChart) in its sample, compare mode: NVDA and
 * AMD as returns rebased to 0%. Memoised, so the replay's clock does not
 * redraw it; it changes only when the refresh adds three days.
 */
export const ReturnChart = memo(function ReturnChart({ refreshed }: { refreshed: boolean }) {
  const sample = useMemo(() => returnChartSample(refreshed), [refreshed]);
  return <StockChart symbol="NVDA" companyName="compared with AMD" sample={sample} />;
});

/* ── Small charts for the key numbers, on the same surface ── */

function SmallCard({ caption, children }: { caption: string; children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card p-3">
      <div className="mb-2 flex items-center justify-between gap-2 px-1">
        <span className="text-[0.75rem] text-[var(--chat-muted)]">{caption}</span>
        <SeriesKey />
      </div>
      <Surface className="p-2">
        <div className="h-[150px] w-full">{children}</div>
      </Surface>
    </div>
  );
}

export const DrawdownChart = memo(function DrawdownChart({ progress, refreshed }: { progress: number; refreshed: boolean }) {
  const all = useMemo(() => drawdownSeries(refreshed), [refreshed]);
  const data = useMemo(() => reveal(all, progress), [all, progress]);
  const axis = useMemo(() => axisOf(all, undefined, 0), [all]);
  return (
    <SmallCard caption="Below the running high">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid {...GRID} />
          <XAxis dataKey="label" tick={TICK} tickLine={false} axisLine={false} minTickGap={40} />
          <YAxis domain={axis.domain} ticks={axis.ticks} tickFormatter={(v: number) => `${v}%`} tick={TICK} tickLine={false} axisLine={false} width={40} />
          {progress >= 1 && <Tooltip content={<Tip fmt={(v) => `${v.toFixed(1)}%`} />} cursor={{ stroke: 'hsl(var(--muted-foreground))', strokeDasharray: '3 3' }} />}
          {TICKERS.map((t) => (
            <Area key={t} type="monotone" dataKey={t} stroke={SERIES[t]} strokeWidth={1.5} fill={SERIES[t]} fillOpacity={0.1} isAnimationActive={false} />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </SmallCard>
  );
});

export const VolatilityChart = memo(function VolatilityChart({ progress, refreshed }: { progress: number; refreshed: boolean }) {
  const all = useMemo(() => volatilitySeries(refreshed), [refreshed]);
  const data = useMemo(() => reveal(all, progress), [all, progress]);
  const axis = useMemo(() => axisOf(all, 0), [all]);
  return (
    <SmallCard caption="Annualised, trailing 21 days">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid {...GRID} />
          <XAxis dataKey="label" tick={TICK} tickLine={false} axisLine={false} minTickGap={40} />
          <YAxis domain={axis.domain} ticks={axis.ticks} tickFormatter={(v: number) => `${v}%`} tick={TICK} tickLine={false} axisLine={false} width={40} />
          {progress >= 1 && <Tooltip content={<Tip fmt={(v) => `${v.toFixed(1)}%`} />} cursor={{ stroke: 'hsl(var(--muted-foreground))', strokeDasharray: '3 3' }} />}
          {TICKERS.map((t) => (
            <Line key={t} type="monotone" dataKey={t} stroke={SERIES[t]} strokeWidth={1.5} dot={false} isAnimationActive={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </SmallCard>
  );
});

export const RevenueChart = memo(function RevenueChart({ progress }: { progress: number }) {
  const data = useMemo(() => QUARTERS.map((q) => ({ label: q.q, NVDA: q.NVDA.rev * progress, AMD: q.AMD.rev * progress })), [progress]);
  return (
    <SmallCard caption="USD billions, last column estimated">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }} barGap={2}>
          <CartesianGrid {...GRID} />
          <XAxis dataKey="label" tick={TICK} tickLine={false} axisLine={false} />
          <YAxis domain={[0, 50]} ticks={[0, 10, 20, 30, 40, 50]} interval={0} tickFormatter={(v: number) => `${v}B`} tick={TICK} tickLine={false} axisLine={false} width={40} />
          {progress >= 1 && <Tooltip content={<Tip fmt={(v) => `${v.toFixed(1)}B`} />} cursor={{ fill: 'hsl(var(--foreground) / 0.04)' }} />}
          {TICKERS.map((t) => (
            <Bar key={t} dataKey={t} fill={SERIES[t]} radius={[2, 2, 0, 0]} isAnimationActive={false}>
              {/* The estimated quarter is drawn fainter */}
              {data.map((_, i) => (
                <Cell key={i} fillOpacity={i === data.length - 1 ? 0.4 : 0.85} />
              ))}
            </Bar>
          ))}
        </BarChart>
      </ResponsiveContainer>
    </SmallCard>
  );
});

export const MarginChart = memo(function MarginChart({ progress }: { progress: number }) {
  const all = useMemo(() => QUARTERS.map((q, i) => ({ i, label: q.q, NVDA: q.NVDA.gm, AMD: q.AMD.gm })), []);
  const data = useMemo(() => reveal(all, progress), [all, progress]);
  return (
    <SmallCard caption="Percent of revenue">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid {...GRID} />
          <XAxis dataKey="label" tick={TICK} tickLine={false} axisLine={false} />
          <YAxis domain={[40, 80]} ticks={[40, 50, 60, 70, 80]} tickFormatter={(v: number) => `${v}%`} tick={TICK} tickLine={false} axisLine={false} width={40} />
          {progress >= 1 && <Tooltip content={<Tip fmt={(v) => `${v.toFixed(1)}%`} />} cursor={{ stroke: 'hsl(var(--muted-foreground))', strokeDasharray: '3 3' }} />}
          {TICKERS.map((t) => (
            <Line key={t} type="monotone" dataKey={t} stroke={SERIES[t]} strokeWidth={1.75} dot={{ r: 3, fill: 'hsl(var(--card))', stroke: SERIES[t], strokeWidth: 1.5 }} isAnimationActive={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </SmallCard>
  );
});
