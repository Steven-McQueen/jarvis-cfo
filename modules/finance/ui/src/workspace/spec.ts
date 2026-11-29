/**
 * Workspace specs: the screen as data.
 *
 * A workspace is a list of panels. Every change to it, whether it comes from
 * the user (clicks, the command bar) or later from the AI agent, is one of
 * the actions below, checked by zod and applied by `applyAction`. Keeping a
 * single, validated action vocabulary is what lets the AI drive the UI safely
 * in a later stage: it gets the same verbs the user has, nothing more.
 */
import { z } from 'zod';

export const PANEL_WIDTHS = [3, 4, 6, 8, 12] as const;
export const MIN_HEIGHT = 2;
export const MAX_HEIGHT = 12;

export const SymbolSchema = z
  .string()
  .trim()
  .min(1)
  .max(12)
  .regex(/^[A-Za-z0-9.^=-]+$/, 'Not a valid ticker symbol')
  .transform((s) => s.toUpperCase());

export const PanelSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  title: z.string().max(80).optional(),
  props: z.record(z.unknown()).default({}),
  w: z.number().int().min(3).max(12),
  h: z.number().int().min(MIN_HEIGHT).max(MAX_HEIGHT),
});
export type PanelSpec = z.infer<typeof PanelSchema>;

export const MAX_ACTIVITY = 40;
export const MAX_SUGGESTIONS = 3;

export const ActivitySchema = z.object({
  at: z.string(),
  /** 'request' starts a run (what the user asked); 'step' is one thing the AI did. */
  kind: z.enum(['request', 'step']),
  text: z.string().max(300),
  ok: z.boolean().default(true),
});
export type ActivityEntry = z.infer<typeof ActivitySchema>;

export const MAX_PLAN_STEPS = 8;

export const PlanStepSchema = z.object({
  text: z.string().max(160),
  status: z.enum(['pending', 'running', 'done', 'skipped']),
});
export type PlanStep = z.infer<typeof PlanStepSchema>;

export const SuggestionSchema = z.object({
  id: z.string(),
  label: z.string().max(120),
  request: z.string().max(500),
});
export type Suggestion = z.infer<typeof SuggestionSchema>;

/** Fields that record what happened on a page rather than how it looks. */
export type PageMeta = Pick<
  WorkspaceSpec,
  'goal' | 'activity' | 'suggestions' | 'name' | 'plan' | 'lastRunAt' | 'autoRefresh' | 'autopilot'
>;

export const WorkspaceSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(60),
  /** Ticker that panels without their own symbol follow. */
  focusSymbol: z.string().nullable().default(null),
  panels: z.array(PanelSchema).max(40),
  updatedAt: z.string(),
  /** The question this page answers, when it was started from a goal. */
  goal: z.string().max(300).nullable().optional(),
  /**
   * What the AI did on this page, newest last. Page history, not layout:
   * undo leaves it alone (see WorkspaceContext).
   */
  activity: z.array(ActivitySchema).max(MAX_ACTIVITY).default([]),
  /** Next steps the AI offered and the user has not answered yet. */
  suggestions: z.array(SuggestionSchema).max(MAX_SUGGESTIONS).default([]),
  /** The plan the AI wrote for its current or last piece of work. */
  plan: z.array(PlanStepSchema).max(MAX_PLAN_STEPS).nullable().optional(),
  /** When the AI last finished working on this page. */
  lastRunAt: z.string().nullable().optional(),
  /** For pages with a goal: let the AI check what changed when the page is opened. */
  autoRefresh: z.boolean().optional(),
  /** Let the AI work through its own suggested next steps without waiting. */
  autopilot: z.boolean().optional(),
});
export type WorkspaceSpec = z.infer<typeof WorkspaceSchema>;

export const ActionSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('add_panel'),
    panelType: z.string(),
    props: z.record(z.unknown()).optional(),
    title: z.string().max(80).optional(),
    w: z.number().int().optional(),
    h: z.number().int().optional(),
    /** Insert position; omitted means at the end. */
    index: z.number().int().min(0).optional(),
  }),
  z.object({ type: z.literal('remove_panel'), panelId: z.string() }),
  z.object({
    type: z.literal('update_panel'),
    panelId: z.string(),
    props: z.record(z.unknown()).optional(),
    title: z.string().max(80).nullable().optional(),
  }),
  z.object({
    type: z.literal('resize_panel'),
    panelId: z.string(),
    w: z.number().int().optional(),
    h: z.number().int().optional(),
  }),
  z.object({ type: z.literal('move_panel'), panelId: z.string(), toIndex: z.number().int().min(0) }),
  z.object({ type: z.literal('set_focus'), symbol: z.string().nullable() }),
  z.object({ type: z.literal('rename_workspace'), name: z.string().trim().min(1).max(60) }),
]);
export type WorkspaceAction = z.infer<typeof ActionSchema>;

export class WorkspaceActionError extends Error {}

/** What a panel type must tell the reducer; the full registry adds the component. */
export interface PanelTypeRules {
  propsSchema: z.ZodTypeAny;
  defaultW: number;
  defaultH: number;
  label: string;
}

export function newId(prefix = 'p'): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

function snapWidth(w: number): number {
  return PANEL_WIDTHS.reduce((best, cur) => (Math.abs(cur - w) < Math.abs(best - w) ? cur : best));
}

function clampHeight(h: number): number {
  return Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, Math.round(h)));
}

function findPanel(ws: WorkspaceSpec, panelId: string): number {
  const i = ws.panels.findIndex((p) => p.id === panelId);
  if (i < 0) throw new WorkspaceActionError(`No panel with id ${panelId}`);
  return i;
}

/**
 * Apply one action to a workspace and return the new workspace.
 * Pure: never mutates its input. Throws WorkspaceActionError on bad input.
 */
export function applyAction(
  ws: WorkspaceSpec,
  raw: unknown,
  getRules: (panelType: string) => PanelTypeRules | undefined,
): WorkspaceSpec {
  const parsed = ActionSchema.safeParse(raw);
  if (!parsed.success) {
    throw new WorkspaceActionError(`Invalid action: ${parsed.error.issues[0]?.message ?? 'unknown'}`);
  }
  const action = parsed.data;
  const panels = [...ws.panels];
  let next: WorkspaceSpec = ws;

  switch (action.type) {
    case 'add_panel': {
      const rules = getRules(action.panelType);
      if (!rules) throw new WorkspaceActionError(`Unknown panel type ${action.panelType}`);
      const props = rules.propsSchema.safeParse(action.props ?? {});
      if (!props.success) {
        throw new WorkspaceActionError(`${rules.label}: ${props.error.issues[0]?.message ?? 'bad settings'}`);
      }
      if (panels.length >= 40) throw new WorkspaceActionError('A workspace holds at most 40 panels');
      const panel: PanelSpec = {
        id: newId(),
        type: action.panelType,
        title: action.title,
        props: props.data as Record<string, unknown>,
        w: snapWidth(action.w ?? rules.defaultW),
        h: clampHeight(action.h ?? rules.defaultH),
      };
      const at = action.index === undefined ? panels.length : Math.min(action.index, panels.length);
      panels.splice(at, 0, panel);
      next = { ...ws, panels };
      break;
    }
    case 'remove_panel': {
      panels.splice(findPanel(ws, action.panelId), 1);
      next = { ...ws, panels };
      break;
    }
    case 'update_panel': {
      const i = findPanel(ws, action.panelId);
      const current = panels[i];
      const rules = getRules(current.type);
      let props = current.props;
      if (action.props) {
        const merged = { ...current.props, ...action.props };
        const checked = rules ? rules.propsSchema.safeParse(merged) : { success: true as const, data: merged };
        if (!checked.success) {
          throw new WorkspaceActionError(`${rules?.label ?? current.type}: ${checked.error.issues[0]?.message ?? 'bad settings'}`);
        }
        props = checked.data as Record<string, unknown>;
      }
      const title = action.title === null ? undefined : action.title ?? current.title;
      panels[i] = { ...current, props, title };
      next = { ...ws, panels };
      break;
    }
    case 'resize_panel': {
      const i = findPanel(ws, action.panelId);
      const current = panels[i];
      panels[i] = {
        ...current,
        w: action.w === undefined ? current.w : snapWidth(action.w),
        h: action.h === undefined ? current.h : clampHeight(action.h),
      };
      next = { ...ws, panels };
      break;
    }
    case 'move_panel': {
      const from = findPanel(ws, action.panelId);
      const [panel] = panels.splice(from, 1);
      panels.splice(Math.min(action.toIndex, panels.length), 0, panel);
      next = { ...ws, panels };
      break;
    }
    case 'set_focus': {
      if (action.symbol === null) {
        next = { ...ws, focusSymbol: null };
      } else {
        const sym = SymbolSchema.safeParse(action.symbol);
        if (!sym.success) throw new WorkspaceActionError(sym.error.issues[0]?.message ?? 'Bad symbol');
        next = { ...ws, focusSymbol: sym.data };
      }
      break;
    }
    case 'rename_workspace': {
      next = { ...ws, name: action.name };
      break;
    }
  }

  return { ...next, updatedAt: new Date().toISOString() };
}
