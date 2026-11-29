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
  /** The page this answer works on (plan and activity go there). */
  pageId?: string;
  /** The steps of the plan set in this answer, to name them in the activity log. */
  plan?: string[];
}

function panelIdAt(ws: Workspace, ref: unknown): string | null {
  const panels = ws.getActive().panels;
  const n = Number(ref);
  if (Number.isInteger(n) && n >= 1 && n <= panels.length) return panels[n - 1].id;
  const byId = panels.find((p) => p.id === ref);
  return byId ? byId.id : null;
}

function text(v: unknown, max = 80): string | undefined {
  return typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined;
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
          props: {
            text: String(args.text ?? '').slice(0, 4000),
            sources: Array.isArray(args.sources) ? args.sources.map((x) => String(x).slice(0, 80)).slice(0, 8) : undefined,
          },
          title: typeof args.title === 'string' && args.title.trim() ? args.title.slice(0, 80) : undefined,
          w: typeof args.width === 'string' ? WIDTHS[args.width] : undefined,
          index: Number.isInteger(position) && position >= 1 ? position - 1 : undefined,
        },
        `Wrote a section${typeof args.title === 'string' && args.title ? `: ${args.title}` : ''}`,
      );
    }
    case 'ui_add_chart': {
      const position = Number(args.position);
      const symbols = Array.isArray(args.symbols) ? args.symbols.map((x) => String(x).toUpperCase()) : [String(args.symbols ?? '').toUpperCase()];
      return run(
        ws,
        {
          type: 'add_panel',
          panelType: 'chart',
          props: {
            kind: args.kind,
            symbols,
            range: typeof args.range === 'string' ? args.range : undefined,
            metric: typeof args.metric === 'string' ? args.metric : undefined,
            period: typeof args.period === 'string' ? args.period : undefined,
            caption: typeof args.caption === 'string' ? args.caption.slice(0, 300) : undefined,
          },
          title: text(args.title),
          w: typeof args.width === 'string' ? WIDTHS[args.width] : undefined,
          index: Number.isInteger(position) && position >= 1 ? position - 1 : undefined,
        },
        `Made a chart: ${text(args.title) ?? symbols.join(', ')}`,
      );
    }
    case 'ui_add_table':
    case 'ui_add_metrics': {
      const position = Number(args.position);
      const isTable = name === 'ui_add_table';
      const caption = typeof args.caption === 'string' ? args.caption.slice(0, 300) : undefined;
      const props = isTable
        ? { symbols: Array.isArray(args.symbols) ? args.symbols.map((x) => String(x).toUpperCase()) : [], fields: args.fields, caption }
        : { symbol: String(args.symbol ?? '').toUpperCase(), fields: args.fields, caption };
      return run(
        ws,
        {
          type: 'add_panel',
          panelType: isTable ? 'table' : 'metrics',
          props,
          title: text(args.title),
          w: typeof args.width === 'string' ? WIDTHS[args.width] : undefined,
          index: Number.isInteger(position) && position >= 1 ? position - 1 : undefined,
        },
        `Made ${isTable ? 'a table' : 'key numbers'}: ${text(args.title) ?? ''}`.trim(),
      );
    }
    case 'ui_set_plan': {
      const steps = (Array.isArray(args.steps) ? args.steps : [])
        .map((x) => text(x, 160))
        .filter((x): x is string => !!x)
        .slice(0, 8)
        .map((t) => ({ text: t, status: 'pending' as const }));
      if (!steps.length) return { ok: false, label: 'Skipped an empty plan' };
      ws.updateMeta(() => ({ plan: steps }), turn.pageId);
      turn.plan = steps.map((st) => st.text);
      return { ok: true, label: `Planned ${steps.length} steps` };
    }
    case 'ui_update_plan': {
      const n = Number(args.step);
      const status = args.status === 'running' || args.status === 'done' || args.status === 'skipped' ? args.status : null;
      if (!Number.isInteger(n) || !status) return { ok: false, label: 'Skipped a plan update' };
      const stepText = turn.plan?.[n - 1] ?? '';
      ws.updateMeta((w) => ({ plan: (w.plan ?? []).map((st, i) => (i === n - 1 ? { ...st, status } : st)) }), turn.pageId);
      // Only finished steps go to the activity log; "running" shows in the plan itself.
      return { ok: true, label: status === 'running' ? '' : stepText ? `${status === 'done' ? 'Done' : 'Skipped'}: ${stepText}` : `${status === 'done' ? 'Done' : 'Skipped'} step ${n}` };
    }
    case 'ui_suggest_next': {
      const label = text(args.label, 120);
      const request = text(args.request, 500);
      if (!label || !request) return { ok: false, label: 'Skipped an empty suggestion' };
      ws.addSuggestion({ label, request });
      return { ok: true, label: `Suggested: ${label}` };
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
