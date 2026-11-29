/**
 * Screen context: a short, structured description of what the user sees,
 * sent with every copilot message. Text, not screenshots, so it is cheap and
 * small models can use it too. The backend's ui_tools.screen_prompt reads it.
 */
import type { WorkspaceSpec } from '../spec';
import { getPanelType, listPanelTypes } from '../registry';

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
  }[];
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
      };
    }),
    panelTypes: listPanelTypes().map((t) => ({
      type: t.type,
      label: t.label,
      description: t.description,
      usesSymbol: !!t.usesSymbol,
      defaultW: t.defaultW,
    })),
    highlighted: highlighted >= 0 ? highlighted + 1 : undefined,
  };
}
