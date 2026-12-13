// Category tags (strategies, news categories, stock tags) use the chart palette.
// Green and red stay reserved for gains and losses, so no category uses them.
export const TAG_TONES = {
  ember: 'bg-primary/15 text-primary border-primary/30',
  frost: 'bg-chart-2/15 text-chart-2 border-chart-2/30',
  sand: 'bg-chart-3/15 text-chart-3 border-chart-3/30',
  slate: 'bg-chart-4/15 text-chart-4 border-chart-4/30',
  lilac: 'bg-chart-5/15 text-chart-5 border-chart-5/30',
  caution: 'bg-warning/15 text-warning border-warning/30',
  neutral: 'bg-muted text-muted-foreground border-border',
} as const;

export type TagTone = keyof typeof TAG_TONES;

// Portfolio strategies: one tone each, the same in tables and charts.
export const STRATEGY_TONE: Record<string, TagTone> = {
  'Core Quality': 'frost',
  Growth: 'lilac',
  Tactical: 'ember',
  'Macro Bet': 'slate',
  Income: 'sand',
};

const TONE_FILL: Record<TagTone, string> = {
  ember: 'hsl(var(--primary))',
  frost: 'hsl(var(--chart-2))',
  sand: 'hsl(var(--chart-3))',
  slate: 'hsl(var(--chart-4))',
  lilac: 'hsl(var(--chart-5))',
  caution: 'hsl(var(--warning))',
  neutral: 'hsl(var(--muted-foreground))',
};

export const strategyClasses = (strategy: string): string =>
  TAG_TONES[STRATEGY_TONE[strategy] ?? 'neutral'];

export const strategyFill = (strategy: string): string =>
  TONE_FILL[STRATEGY_TONE[strategy] ?? 'neutral'];
