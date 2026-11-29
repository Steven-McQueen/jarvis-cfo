/**
 * Applies the copilot's ui_ tool calls to the workspace, as source "ai".
 *
 * The backend checks each call against its copy of the screen and reports
 * ok or not; only calls it accepted reach here. Panels are referred to by
 * their 1-based number on screen, resolved against the latest workspace so
 * that several calls in one answer build on each other, like on the server.
 */
import type { WorkspaceAction } from '../spec';
import type { useWorkspace } from '../WorkspaceContext';

type Workspace = ReturnType<typeof useWorkspace>;

const WIDTHS: Record<string, number> = { quarter: 3, third: 4, half: 6, two_thirds: 8, full: 12 };

export interface BridgeResult {
  ok: boolean;
  /** Short line shown in the chat, e.g. "Focused NVDA". */
  label: string;
}

export interface BridgeTurn {
  /** Set once the AI opened another workspace; later panel calls are skipped. */
  switched: boolean;
}

function panelIdAt(ws: Workspace, ref: unknown): string | null {
  const panels = ws.getActive().panels;
  const n = Number(ref);
  if (Number.isInteger(n) && n >= 1 && n <= panels.length) return panels[n - 1].id;
  const byId = panels.find((p) => p.id === ref);
  return byId ? byId.id : null;
}

function run(ws: Workspace, action: WorkspaceAction, label: string): BridgeResult {
  const r = ws.dispatch(action, 'ai');
  return r.ok ? { ok: true, label } : { ok: false, label: `${label} failed: ${r.error}` };
}

export function applyUiToolCall(
  ws: Workspace,
  turn: BridgeTurn,
  name: string,
  args: Record<string, unknown>,
): BridgeResult {
  if (turn.switched && name !== 'ui_open_workspace') {
    return { ok: false, label: 'Skipped a change meant for the previous workspace' };
  }

  switch (name) {
    case 'ui_focus_ticker': {
      const symbol = String(args.symbol ?? '').toUpperCase();
      return run(ws, { type: 'set_focus', symbol }, `Focused ${symbol}`);
    }
    case 'ui_highlight_panel': {
      const id = panelIdAt(ws, args.panel);
      if (!id) return { ok: false, label: `No panel ${String(args.panel)} to highlight` };
      ws.setHighlight({ panelId: id, note: String(args.note ?? '').slice(0, 240) });
      return { ok: true, label: `Pointed at panel ${String(args.panel)}` };
    }
    case 'ui_start_tour': {
      const raw = Array.isArray(args.steps) ? (args.steps as { panel?: unknown; note?: unknown }[]) : [];
      const steps = raw
        .map((st) => ({ panelId: panelIdAt(ws, st.panel), note: String(st.note ?? '').slice(0, 240) }))
        .filter((st): st is { panelId: string; note: string } => !!st.panelId && !!st.note);
      if (!steps.length) return { ok: false, label: 'Could not start the tour' };
      ws.startTour(steps);
      return { ok: true, label: `Started a ${steps.length}-step tour` };
    }
    case 'ui_add_note': {
      const position = Number(args.position);
      return run(
        ws,
        {
          type: 'add_panel',
          panelType: 'note',
          props: { text: String(args.text ?? '').slice(0, 4000) },
          title: typeof args.title === 'string' && args.title.trim() ? args.title.slice(0, 80) : undefined,
          w: typeof args.width === 'string' ? WIDTHS[args.width] : undefined,
          index: Number.isInteger(position) && position >= 1 ? position - 1 : undefined,
        },
        `Added a note${typeof args.title === 'string' && args.title ? `: ${args.title}` : ''}`,
      );
    }
    case 'ui_open_workspace': {
      const target = ws.workspaces.find((w) => w.name.toLowerCase() === String(args.name ?? '').toLowerCase());
      if (!target) return { ok: false, label: `No workspace named ${String(args.name)}` };
      ws.switchWorkspace(target.id);
      turn.switched = true;
      return { ok: true, label: `Opened ${target.name}` };
    }
    case 'ui_add_panel': {
      const position = Number(args.position);
      const symbol = typeof args.symbol === 'string' ? args.symbol.toUpperCase() : undefined;
      return run(
        ws,
        {
          type: 'add_panel',
          panelType: String(args.panel_type ?? ''),
          props: symbol ? { symbol } : undefined,
          title: undefined,
          w: typeof args.width === 'string' ? WIDTHS[args.width] : undefined,
          index: Number.isInteger(position) && position >= 1 ? position - 1 : undefined,
        },
        `Added ${String(args.panel_type)}${symbol ? ` for ${symbol}` : ''}`,
      );
    }
    case 'ui_remove_panel': {
      const id = panelIdAt(ws, args.panel);
      if (!id) return { ok: false, label: `No panel ${String(args.panel)} to close` };
      if (ws.isInUse(id)) return { ok: false, label: `Left panel ${String(args.panel)} open because you were using it` };
      return run(ws, { type: 'remove_panel', panelId: id }, `Closed panel ${String(args.panel)}`);
    }
    case 'ui_resize_panel': {
      const id = panelIdAt(ws, args.panel);
      if (!id) return { ok: false, label: `No panel ${String(args.panel)} to resize` };
      if (ws.isInUse(id)) return { ok: false, label: `Left panel ${String(args.panel)} as is because you were using it` };
      return run(
        ws,
        {
          type: 'resize_panel',
          panelId: id,
          w: typeof args.width === 'string' ? WIDTHS[args.width] : undefined,
          h: typeof args.height === 'number' ? args.height : undefined,
        },
        `Resized panel ${String(args.panel)}`,
      );
    }
    case 'ui_move_panel': {
      const id = panelIdAt(ws, args.panel);
      const to = Number(args.to_position);
      if (!id || !Number.isInteger(to) || to < 1) return { ok: false, label: `Could not move panel ${String(args.panel)}` };
      if (ws.isInUse(id)) return { ok: false, label: `Left panel ${String(args.panel)} in place because you were using it` };
      return run(ws, { type: 'move_panel', panelId: id, toIndex: to - 1 }, `Moved panel ${String(args.panel)} to ${to}`);
    }
    default:
      return { ok: false, label: `Unknown screen action ${name}` };
  }
}
