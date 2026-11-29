/**
 * Workspace state: the saved workspaces, which one is open, undo and redo,
 * and a log of every action with who made it (user now, the AI later).
 *
 * Saved in this browser's localStorage for now. The spec format is the same
 * one the backend will store once workspaces move server side.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { z } from 'zod';
import {
  applyAction,
  MAX_ACTIVITY,
  MAX_SUGGESTIONS,
  newId,
  WorkspaceActionError,
  WorkspaceSchema,
  type ActivityEntry,
  type PageMeta,
  type Suggestion,
  type WorkspaceAction,
  type WorkspaceSpec,
} from './spec';
import { getPanelType } from './registry';
import { fromGoal, fromTemplate } from './templates';

const STORAGE_KEY = 'alphastream.workspaces.v1';
const HISTORY_LIMIT = 50;
const LOG_LIMIT = 100;

export type ActionSource = 'user' | 'ai';

export interface ActionLogEntry {
  at: string;
  source: ActionSource;
  workspaceId: string;
  action: WorkspaceAction;
}

interface History {
  past: WorkspaceSpec[];
  future: WorkspaceSpec[];
}

interface State {
  workspaces: WorkspaceSpec[];
  activeId: string;
  history: Record<string, History>;
  log: ActionLogEntry[];
}

type Msg =
  | { kind: 'apply'; next: WorkspaceSpec; entries: ActionLogEntry[] }
  | { kind: 'undo' }
  | { kind: 'redo' }
  | { kind: 'create'; ws: WorkspaceSpec }
  | { kind: 'switch'; id: string }
  | { kind: 'delete'; id: string }
  | { kind: 'restore_defaults' }
  | { kind: 'meta'; id: string; patch: (ws: WorkspaceSpec) => Partial<PageMeta> };

function defaults(): State {
  const workspaces = [fromTemplate('market'), fromTemplate('stock'), fromTemplate('earnings')];
  return { workspaces, activeId: workspaces[0].id, history: {}, log: [] };
}

const StoredSchema = z.object({
  workspaces: z.array(WorkspaceSchema).min(1),
  activeId: z.string(),
});

function load(): State {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults();
    const parsed = StoredSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return defaults();
    // Drop panels whose type no longer exists, so an old save never breaks the page.
    const workspaces = parsed.data.workspaces.map((ws) => ({
      ...ws,
      panels: ws.panels.filter((p) => getPanelType(p.type)),
    }));
    const activeId = workspaces.some((w) => w.id === parsed.data.activeId) ? parsed.data.activeId : workspaces[0].id;
    return { workspaces, activeId, history: {}, log: [] };
  } catch {
    return defaults();
  }
}

function replaceActive(state: State, next: WorkspaceSpec): WorkspaceSpec[] {
  return state.workspaces.map((w) => (w.id === next.id ? next : w));
}

/** Undo and redo change the layout only; the page's goal, activity and suggestions stay current. */
function keepMeta(snapshot: WorkspaceSpec, current: WorkspaceSpec): WorkspaceSpec {
  return {
    ...snapshot,
    goal: current.goal,
    activity: current.activity,
    suggestions: current.suggestions,
    plan: current.plan,
    lastRunAt: current.lastRunAt,
    autoRefresh: current.autoRefresh,
    autopilot: current.autopilot,
  };
}

function reducer(state: State, msg: Msg): State {
  const active = state.workspaces.find((w) => w.id === state.activeId) ?? state.workspaces[0];
  const hist = state.history[active.id] ?? { past: [], future: [] };

  switch (msg.kind) {
    case 'apply':
      return {
        ...state,
        // Layout changes never carry the page's goal or activity; those only change through 'meta'.
        workspaces: replaceActive(state, keepMeta(msg.next, active)),
        history: {
          ...state.history,
          [active.id]: { past: [...hist.past, active].slice(-HISTORY_LIMIT), future: [] },
        },
        log: [...state.log, ...msg.entries].slice(-LOG_LIMIT),
      };
    case 'undo': {
      const prev = hist.past[hist.past.length - 1];
      if (!prev) return state;
      return {
        ...state,
        workspaces: replaceActive(state, keepMeta(prev, active)),
        history: { ...state.history, [active.id]: { past: hist.past.slice(0, -1), future: [active, ...hist.future] } },
      };
    }
    case 'redo': {
      const [nextWs, ...rest] = hist.future;
      if (!nextWs) return state;
      return {
        ...state,
        workspaces: replaceActive(state, keepMeta(nextWs, active)),
        history: { ...state.history, [active.id]: { past: [...hist.past, active], future: rest } },
      };
    }
    case 'create':
      return { ...state, workspaces: [...state.workspaces, msg.ws], activeId: msg.ws.id };
    case 'switch':
      return state.workspaces.some((w) => w.id === msg.id) ? { ...state, activeId: msg.id } : state;
    case 'delete': {
      if (state.workspaces.length <= 1) return state;
      const workspaces = state.workspaces.filter((w) => w.id !== msg.id);
      const activeId = state.activeId === msg.id ? workspaces[0].id : state.activeId;
      return { ...state, workspaces, activeId };
    }
    case 'restore_defaults':
      return { ...defaults(), log: state.log };
    case 'meta':
      return {
        ...state,
        workspaces: state.workspaces.map((w) => (w.id === msg.id ? { ...w, ...msg.patch(w) } : w)),
      };
  }
}

export interface DispatchResult {
  ok: boolean;
  error?: string;
}

/** A panel the AI is pointing at, with its note. */
export interface Highlight {
  panelId: string;
  note: string;
  /** Set while a guided tour runs: this step's number and the step count. */
  step?: number;
  steps?: number;
}

export interface TourStep {
  panelId: string;
  note: string;
}

/** AI changes since the user last chose Keep or Undo. */
export interface AiReview {
  workspaceId: string;
  before: WorkspaceSpec;
  panelIds: string[];
  count: number;
}

/** How long a panel counts as "in use" after the user touched it. */
const USER_TOUCH_MS = 5000;

interface WorkspaceContextValue {
  workspaces: WorkspaceSpec[];
  active: WorkspaceSpec;
  log: ActionLogEntry[];
  canUndo: boolean;
  canRedo: boolean;
  /** Apply one action, or several as a single undo step. All or nothing. */
  dispatch: (action: WorkspaceAction | WorkspaceAction[], source?: ActionSource) => DispatchResult;
  undo: () => void;
  redo: () => void;
  createWorkspace: (templateKey: string, name?: string) => void;
  switchWorkspace: (id: string) => void;
  deleteWorkspace: (id: string) => void;
  restoreDefaults: () => void;
  /** Latest workspace, also between renders (the AI applies several actions in a row). */
  getActive: () => WorkspaceSpec;
  highlight: Highlight | null;
  /** Clears the highlight; also ends a running tour. */
  setHighlight: (h: Highlight | null) => void;
  startTour: (steps: TourStep[]) => void;
  /** Move through a running tour: +1 next, -1 back. */
  tourStep: (delta: number) => void;
  aiReview: AiReview | null;
  keepAiChanges: () => void;
  undoAiChanges: () => void;
  /** Remember that the user is working in a panel, so the AI leaves it alone for a moment. */
  noteUserTouch: (panelId: string) => void;
  isInUse: (panelId: string) => boolean;
  /** Start a new page from a question; the caller then asks the AI to build it. */
  createFromGoal: (goal: string) => void;
  /** Give the active page a goal (and a name from it) without touching its layout history. */
  setGoal: (goal: string) => void;
  /** Record what the AI did on the active page (not part of undo). */
  logActivity: (entry: Omit<ActivityEntry, 'at'>, workspaceId?: string) => void;
  addSuggestion: (s: Omit<Suggestion, 'id'>) => void;
  /** Change a page's goal, activity, plan or settings without touching layout history. */
  updateMeta: (patch: (ws: WorkspaceSpec) => Partial<PageMeta>, workspaceId?: string) => void;
  /** The module the AI added most recently, for a moment, so the page can show it arriving. */
  arriving: string | null;
  dismissSuggestion: (id: string) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [state, send] = useReducer(reducer, undefined, load);
  const active = state.workspaces.find((w) => w.id === state.activeId) ?? state.workspaces[0];
  const hist = state.history[active.id];
  const activeRef = useRef(active);
  activeRef.current = active;
  const touchRef = useRef<{ panelId: string; at: number } | null>(null);
  const [pointer, setPointer] = useState<Highlight | null>(null);
  const [tour, setTour] = useState<{ steps: TourStep[]; index: number } | null>(null);
  const highlight = useMemo<Highlight | null>(
    () => (tour ? { ...tour.steps[tour.index], step: tour.index + 1, steps: tour.steps.length } : pointer),
    [tour, pointer],
  );
  const setHighlight = useCallback((h: Highlight | null) => {
    setTour(null);
    setPointer(h);
  }, []);
  const [aiReview, setAiReview] = useState<AiReview | null>(null);
  const [arriving, setArriving] = useState<string | null>(null);
  const arrivingTimer = useRef<number | undefined>(undefined);

  // A review belongs to one workspace; switching away keeps the changes.
  useEffect(() => {
    if (aiReview && aiReview.workspaceId !== active.id) setAiReview(null);
    if (highlight && !active.panels.some((p) => p.id === highlight.panelId)) setHighlight(null);
  }, [active, aiReview, highlight, setHighlight]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ workspaces: state.workspaces, activeId: state.activeId }),
      );
    } catch {
      // Storage can be full or blocked; the workspace still works for this visit.
    }
  }, [state.workspaces, state.activeId]);

  const dispatch = useCallback(
    (action: WorkspaceAction | WorkspaceAction[], source: ActionSource = 'user'): DispatchResult => {
      const actions = Array.isArray(action) ? action : [action];
      if (!actions.length) return { ok: true };
      const current = activeRef.current;
      try {
        let next = current;
        for (const a of actions) next = applyAction(next, a, getPanelType);
        const entries = actions.map((a) => ({ at: next.updatedAt, source, workspaceId: current.id, action: a }));
        send({ kind: 'apply', next, entries });
        activeRef.current = next;
        if (source === 'ai') {
          const before = new Set(current.panels.map((p) => p.id));
          const touched = next.panels
            .filter((p) => !before.has(p.id))
            .map((p) => p.id)
            .concat(actions.flatMap((a) => ('panelId' in a ? [a.panelId] : [])));
          const added = next.panels.find((p) => !before.has(p.id));
          if (added) {
            setArriving(added.id);
            window.clearTimeout(arrivingTimer.current);
            arrivingTimer.current = window.setTimeout(() => setArriving(null), 2500);
          }
          setAiReview((r) =>
            r && r.workspaceId === current.id
              ? { ...r, panelIds: [...new Set([...r.panelIds, ...touched])], count: r.count + actions.length }
              : { workspaceId: current.id, before: current, panelIds: touched, count: actions.length },
          );
        }
        return { ok: true };
      } catch (e) {
        if (e instanceof WorkspaceActionError) return { ok: false, error: e.message };
        throw e;
      }
    },
    [],
  );

  const undoAiChanges = useCallback(() => {
    if (aiReview && aiReview.workspaceId === activeRef.current.id) {
      const restored = { ...keepMeta(aiReview.before, activeRef.current), updatedAt: new Date().toISOString() };
      send({ kind: 'apply', next: restored, entries: [] });
      activeRef.current = restored;
    }
    setAiReview(null);
    setHighlight(null);
  }, [aiReview, setHighlight]);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      workspaces: state.workspaces,
      active,
      log: state.log,
      canUndo: !!hist?.past.length,
      canRedo: !!hist?.future.length,
      dispatch,
      undo: () => send({ kind: 'undo' }),
      redo: () => send({ kind: 'redo' }),
      createWorkspace: (templateKey, name) => send({ kind: 'create', ws: fromTemplate(templateKey, name) }),
      switchWorkspace: (id) => send({ kind: 'switch', id }),
      deleteWorkspace: (id) => send({ kind: 'delete', id }),
      restoreDefaults: () => send({ kind: 'restore_defaults' }),
      getActive: () => activeRef.current,
      highlight,
      setHighlight,
      startTour: (steps) => {
        setPointer(null);
        setTour(steps.length ? { steps, index: 0 } : null);
      },
      tourStep: (delta) =>
        setTour((t) => (t ? { ...t, index: Math.max(0, Math.min(t.steps.length - 1, t.index + delta)) } : t)),
      aiReview,
      keepAiChanges: () => setAiReview(null),
      undoAiChanges,
      noteUserTouch: (panelId) => {
        touchRef.current = { panelId, at: Date.now() };
      },
      createFromGoal: (goal) => {
        const ws = fromGoal(goal);
        activeRef.current = ws;
        send({ kind: 'create', ws });
      },
      setGoal: (goal) => {
        const named = fromGoal(goal);
        send({ kind: 'meta', id: activeRef.current.id, patch: () => ({ goal: named.goal, name: named.name }) });
        activeRef.current = { ...activeRef.current, goal: named.goal, name: named.name };
      },
      logActivity: (entry, workspaceId) =>
        send({
          kind: 'meta',
          id: workspaceId ?? activeRef.current.id,
          patch: (w) => ({ activity: [...(w.activity ?? []), { ...entry, at: new Date().toISOString() }].slice(-MAX_ACTIVITY) }),
        }),
      updateMeta: (patch, workspaceId) => send({ kind: 'meta', id: workspaceId ?? activeRef.current.id, patch }),
      arriving,
      addSuggestion: (sg) =>
        send({
          kind: 'meta',
          id: activeRef.current.id,
          patch: (w) => ({ suggestions: [...(w.suggestions ?? []), { ...sg, id: newId('s') }].slice(-MAX_SUGGESTIONS) }),
        }),
      dismissSuggestion: (id) =>
        send({
          kind: 'meta',
          id: activeRef.current.id,
          patch: (w) => ({ suggestions: (w.suggestions ?? []).filter((x) => x.id !== id) }),
        }),
      isInUse: (panelId) =>
        !!touchRef.current && touchRef.current.panelId === panelId && Date.now() - touchRef.current.at < USER_TOUCH_MS,
    }),
    [state.workspaces, state.log, active, hist, dispatch, highlight, setHighlight, aiReview, undoAiChanges, arriving],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
