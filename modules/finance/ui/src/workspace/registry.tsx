/**
 * Panel registry: every kind of panel a workspace can hold.
 *
 * Each entry says what the panel shows, which settings it takes (a zod
 * schema), its default size and the words the command bar knows it by. The
 * descriptions are written so they can be handed to the AI agent as-is in a
 * later stage: this list is the agent's menu of what it can put on screen.
 */
import type { ComponentProps, ComponentType } from 'react';
import { z } from 'zod';
import { IndicesOverview } from '@/components/market/IndicesOverview';
import { TodaysMarketInsight } from '@/components/finance/TodaysMarketInsight';
import { RecentDevelopments } from '@/components/finance/RecentDevelopments';
import { SP500Heatmap } from '@/components/finance/SP500Heatmap';
import { MacroIndicators } from '@/components/market/MacroIndicators';
import { MacroCharts } from '@/components/market/MacroCharts';
import { EarningsHub } from '@/components/finance/EarningsHub';
import { TopMovers } from '@/components/finance/TopMovers';
import { StandoutsCard } from '@/components/finance/StandoutsCard';
import { ThemesExplorer } from '@/components/finance/ThemesExplorer';
import { MyWatchlist } from '@/components/finance/MyWatchlist';
import { MarketNewsSummary } from '@/components/market/MarketNewsSummary';
import { StockChart } from '@/components/charts/StockChart';
import { SymbolSchema, type PanelTypeRules } from './spec';
import { StockQuotePanel } from './panels/StockQuotePanel';
import { CompanyNewsPanel } from './panels/CompanyNewsPanel';
import { NotePanel } from './panels/NotePanel';
import { GeneratedChart } from './panels/GeneratedChart';
import { GeneratedTable, MetricTiles } from './panels/GeneratedTable';
import { ChartPropsSchema, MetricsPropsSchema, TablePropsSchema } from './generated';

export interface PanelRenderProps {
  panelId: string;
  props: Record<string, unknown>;
  /** The workspace's focus ticker, for panels that follow it. */
  focusSymbol: string | null;
}

export interface PanelType extends PanelTypeRules {
  type: string;
  description: string;
  /** Command-bar words, upper case. */
  aliases: string[];
  /** True when the panel shows one ticker (its own, or the workspace focus). */
  usesSymbol?: boolean;
  /**
   * True for charts that fill whatever box they get (they need a set height).
   * Every other panel grows with its content and the page scrolls.
   */
  fixedHeight?: boolean;
  /**
   * Composed by the AI from a description (tickers, fields, period). Not in
   * the Add module menu or the command bar; the AI adds these with their own tools.
   */
  generated?: boolean;
  /** True when the component draws its own card; otherwise the workspace gives it one. */
  ownCard?: boolean;
  Component: ComponentType<PanelRenderProps>;
}

const noProps = z.object({}).passthrough();

/** Settings for panels about one ticker. Without a symbol they follow the workspace focus. */
const symbolProps = z.object({ symbol: SymbolSchema.optional() }).passthrough();

function wrap(C: ComponentType): ComponentType<PanelRenderProps> {
  const Wrapped = () => <C />;
  Wrapped.displayName = `Panel(${C.displayName ?? C.name})`;
  return Wrapped;
}

function NeedsSymbol() {
  return (
    <p className="p-4 text-sm text-muted-foreground">
      No ticker yet. Type one in the command bar, for example AAPL.
    </p>
  );
}

function symbolOf({ props, focusSymbol }: PanelRenderProps): string | null {
  return (typeof props.symbol === 'string' && props.symbol) || focusSymbol;
}

const PANEL_TYPES: PanelType[] = [
  {
    type: 'indices',
    fixedHeight: true,
    label: 'Indices',
    description: 'Intraday charts of the major stock indices.',
    aliases: ['INDICES', 'INDEX', 'IDX'],
    propsSchema: noProps,
    defaultW: 12,
    defaultH: 5,
    ownCard: true,
    Component: wrap(IndicesOverview),
  },
  {
    type: 'market-insight',
    label: "Today's insight",
    description: 'Short written summary of what is driving the market today.',
    aliases: ['INSIGHT', 'SUMMARY'],
    propsSchema: noProps,
    defaultW: 12,
    defaultH: 4,
    ownCard: true,
    Component: wrap(TodaysMarketInsight),
  },
  {
    type: 'recent-developments',
    label: 'Recent developments',
    description: 'Notable company and market developments from the last days.',
    aliases: ['DEVELOPMENTS', 'DEV'],
    propsSchema: noProps,
    defaultW: 12,
    defaultH: 5,
    ownCard: true,
    Component: wrap(RecentDevelopments),
  },
  {
    type: 'heatmap',
    fixedHeight: true,
    label: 'S&P 500 heatmap',
    description: 'S&P 500 constituents sized by market cap and coloured by daily change.',
    aliases: ['HEATMAP', 'HEAT', 'MAP'],
    propsSchema: noProps,
    defaultW: 6,
    defaultH: 7,
    ownCard: true,
    Component: wrap(SP500Heatmap),
  },
  {
    type: 'macro-indicators',
    label: 'Macro indicators',
    description: 'Latest macro readings such as rates, inflation and unemployment.',
    aliases: ['MACRO', 'ECO'],
    propsSchema: noProps,
    defaultW: 6,
    defaultH: 7,
    ownCard: true,
    Component: wrap(MacroIndicators),
  },
  {
    type: 'macro-charts',
    fixedHeight: true,
    label: 'Macro charts',
    description: 'History of treasury yields, CPI and the VIX.',
    aliases: ['MACROCHARTS', 'RATES', 'YIELDS'],
    propsSchema: noProps,
    defaultW: 12,
    defaultH: 6,
    ownCard: true,
    Component: wrap(MacroCharts),
  },
  {
    type: 'earnings',
    label: 'Earnings',
    description: 'Earnings calendar with upcoming and recent reports.',
    aliases: ['EARNINGS', 'ERN', 'EPS'],
    propsSchema: noProps,
    defaultW: 12,
    defaultH: 7,
    ownCard: true,
    Component: wrap(EarningsHub),
  },
  {
    type: 'top-movers',
    label: 'Top movers',
    description: 'Biggest gainers and losers today.',
    aliases: ['MOVERS', 'MOV', 'GAINERS', 'LOSERS'],
    propsSchema: noProps,
    defaultW: 6,
    defaultH: 6,
    ownCard: true,
    Component: wrap(TopMovers),
  },
  {
    type: 'standouts',
    label: 'Standouts',
    description: 'Stocks that stand out today on volume or unusual moves.',
    aliases: ['STANDOUTS', 'UNUSUAL'],
    propsSchema: noProps,
    defaultW: 6,
    defaultH: 6,
    ownCard: true,
    Component: wrap(StandoutsCard),
  },
  {
    type: 'themes',
    label: 'Themes',
    description: 'Market themes and the stocks in each.',
    aliases: ['THEMES', 'THEME'],
    propsSchema: noProps,
    defaultW: 12,
    defaultH: 6,
    ownCard: true,
    Component: wrap(ThemesExplorer),
  },
  {
    type: 'watchlist',
    label: 'Watchlist',
    description: "The user's watchlist with live prices.",
    aliases: ['WATCHLIST', 'WATCH', 'WL'],
    propsSchema: noProps,
    defaultW: 6,
    defaultH: 6,
    ownCard: true,
    Component: wrap(MyWatchlist),
  },
  {
    type: 'market-news',
    label: 'Market news',
    description: 'General market news summary.',
    aliases: ['MARKETNEWS', 'HEADLINES', 'TOP'],
    propsSchema: noProps,
    defaultW: 6,
    defaultH: 6,
    ownCard: true,
    Component: wrap(MarketNewsSummary),
  },
  {
    type: 'stock-quote',
    label: 'Quote',
    description: 'Price, returns and key valuation numbers for one ticker.',
    aliases: ['QUOTE', 'Q', 'DES'],
    usesSymbol: true,
    propsSchema: symbolProps,
    defaultW: 4,
    defaultH: 6,
    Component: (p) => {
      const symbol = symbolOf(p);
      return symbol ? <StockQuotePanel symbol={symbol} /> : <NeedsSymbol />;
    },
  },
  {
    type: 'stock-chart',
    fixedHeight: true,
    label: 'Price chart',
    description: 'Interactive price chart for one ticker with ranges, moving averages and drawing tools.',
    aliases: ['CHART', 'GP', 'GRAPH'],
    usesSymbol: true,
    propsSchema: symbolProps,
    defaultW: 8,
    defaultH: 8,
    Component: (p) => {
      const symbol = symbolOf(p);
      return symbol ? <StockChart key={symbol} symbol={symbol} companyName="" /> : <NeedsSymbol />;
    },
  },
  {
    type: 'company-news',
    label: 'Company news',
    description: 'Latest headlines for one ticker.',
    aliases: ['NEWS', 'CN'],
    usesSymbol: true,
    propsSchema: symbolProps,
    defaultW: 6,
    defaultH: 6,
    Component: (p) => {
      const symbol = symbolOf(p);
      return symbol ? <CompanyNewsPanel symbol={symbol} /> : <NeedsSymbol />;
    },
  },
  {
    type: 'note',
    ownCard: true,
    label: 'Note',
    description: 'A Markdown note: findings, key numbers or a checklist, written by the user or the copilot.',
    aliases: ['NOTE', 'MEMO'],
    propsSchema: z.object({ text: z.string().max(4000).default('') }).passthrough(),
    defaultW: 4,
    defaultH: 4,
    Component: ({ panelId, props }) => (
      <NotePanel
        panelId={panelId}
        text={typeof props.text === 'string' ? props.text : ''}
        sources={Array.isArray(props.sources) ? props.sources.filter((x): x is string => typeof x === 'string').slice(0, 8) : []}
      />
    ),
  },
  {
    type: 'chart',
    label: 'Chart',
    description: 'A chart the AI composes: price or return history, or a statement or ratio history, for up to 5 tickers.',
    aliases: [],
    generated: true,
    fixedHeight: true,
    propsSchema: ChartPropsSchema,
    defaultW: 12,
    defaultH: 5,
    Component: ({ props }) => {
      const p = ChartPropsSchema.safeParse(props);
      return p.success ? <GeneratedChart {...(p.data as ComponentProps<typeof GeneratedChart>)} /> : <p className="p-4 text-sm text-negative">This chart's settings are not valid.</p>;
    },
  },
  {
    type: 'table',
    label: 'Table',
    description: 'A comparison table the AI composes: tickers as rows, chosen fields as columns.',
    aliases: [],
    generated: true,
    propsSchema: TablePropsSchema,
    defaultW: 12,
    defaultH: 4,
    Component: ({ props }) => {
      const p = TablePropsSchema.safeParse(props);
      return p.success ? <GeneratedTable {...(p.data as ComponentProps<typeof GeneratedTable>)} /> : <p className="p-4 text-sm text-negative">This table's settings are not valid.</p>;
    },
  },
  {
    type: 'metrics',
    ownCard: true,
    label: 'Key numbers',
    description: 'Number tiles for one ticker, chosen by the AI.',
    aliases: [],
    generated: true,
    propsSchema: MetricsPropsSchema,
    defaultW: 12,
    defaultH: 3,
    Component: ({ props }) => {
      const p = MetricsPropsSchema.safeParse(props);
      return p.success ? <MetricTiles {...(p.data as ComponentProps<typeof MetricTiles>)} /> : <p className="p-4 text-sm text-negative">These settings are not valid.</p>;
    },
  },
];

const BY_TYPE = new Map(PANEL_TYPES.map((t) => [t.type, t]));
const BY_ALIAS = new Map(PANEL_TYPES.flatMap((t) => t.aliases.map((a) => [a, t] as const)));

export function listPanelTypes(): PanelType[] {
  return PANEL_TYPES;
}

/** Modules a person can add by hand (the AI-composed kinds need a description). */
export function listAddablePanelTypes(): PanelType[] {
  return PANEL_TYPES.filter((t) => !t.generated);
}

export function getPanelType(type: string): PanelType | undefined {
  return BY_TYPE.get(type);
}

export function findPanelTypeByAlias(word: string): PanelType | undefined {
  return BY_ALIAS.get(word.toUpperCase());
}
