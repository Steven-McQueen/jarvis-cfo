/**
 * Screen context: a short, structured description of what the user sees,
 * sent with every copilot message. Text, not screenshots, so it is cheap and
 * small models can use it too. The backend's ui_tools.screen_prompt reads it.
 */
import type { WorkspaceSpec } from '../spec';
import { getPanelType, listAddablePanelTypes } from '../registry';

function list(v: unknown): string {
  return Array.isArray(v) ? v.join(', ') : '';
}

/** One line on what an AI-composed module or note holds, so the AI can refer to it. */
function describe(type: string, props: Record<string, unknown>): string | undefined {
  switch (type) {
    case 'chart':
      return props.kind === 'price'
        ? `price chart of ${list(props.symbols)}, ${String(props.range ?? '1Y')}`
        : `${String(props.metric)} history of ${list(props.symbols)}, ${String(props.period ?? 'annual')}`;
    case 'table':
      return `table of ${list(props.symbols)}: ${list(props.fields)}`;
    case 'metrics':
      return `key numbers for ${String(props.symbol)}: ${list(props.fields)}`;
    case 'note':
      return typeof props.text === 'string' ? `text starting "${props.text.slice(0, 80)}"` : undefined;
    default:
      return undefined;
  }
}

export interface ScreenContext {
  workspace: string;
  focusSymbol: string | null;
  workspaces: string[];
  panels: {
    n: number;
    id: string;
    type: string;
    label: string;
    title?: string;
    /** The ticker shown: the panel's own, or the focus ticker it follows. */
    symbol?: string | null;
    w: number;
    h: number;
    /** What an AI-composed module shows, e.g. "price, NVDA vs AMD, 1Y". */
    detail?: string;
  }[];
  /** The page's goal, when it was started from one. */
  goal?: string;
  panelTypes: { type: string; label: string; description: string; usesSymbol: boolean; defaultW: number }[];
  highlighted?: number;
}

export function buildScreenContext(
  ws: WorkspaceSpec,
  all: WorkspaceSpec[],
  highlightedPanelId?: string | null,
): ScreenContext {
  const highlighted = highlightedPanelId ? ws.panels.findIndex((p) => p.id === highlightedPanelId) : -1;
  return {
    workspace: ws.name,
    focusSymbol: ws.focusSymbol,
    workspaces: all.map((w) => w.name),
    panels: ws.panels.map((p, i) => {
      const t = getPanelType(p.type);
      const own = typeof p.props.symbol === 'string' ? p.props.symbol : null;
      return {
        n: i + 1,
        id: p.id,
        type: p.type,
        label: t?.label ?? p.type,
        title: p.title,
        symbol: t?.usesSymbol ? own ?? ws.focusSymbol : undefined,
        w: p.w,
        h: p.h,
        detail: describe(p.type, p.props),
      };
    }),
    goal: ws.goal ?? undefined,
    panelTypes: listAddablePanelTypes().map((t) => ({
      type: t.type,
      label: t.label,
      description: t.description,
      usesSymbol: !!t.usesSymbol,
      defaultW: t.defaultW,
    })),
    highlighted: highlighted >= 0 ? highlighted + 1 : undefined,
  };
}
