/**
 * Workspace state: the saved workspaces, which one is open, undo and redo,
 * and a log of every action with who made it (user now, the AI later).
 *
 * Saved in this browser's localStorage for now. The spec format is the same
 * one the backend will store once workspaces move server side.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react';
import { z } from 'zod';
import { applyAction, WorkspaceActionError, WorkspaceSchema, type WorkspaceAction, type WorkspaceSpec } from './spec';
import { getPanelType } from './registry';
import { fromTemplate } from './templates';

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
  | { kind: 'restore_defaults' };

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

function reducer(state: State, msg: Msg): State {
  const active = state.workspaces.find((w) => w.id === state.activeId) ?? state.workspaces[0];
  const hist = state.history[active.id] ?? { past: [], future: [] };

  switch (msg.kind) {
    case 'apply':
      return {
        ...state,
        workspaces: replaceActive(state, msg.next),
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
        workspaces: replaceActive(state, prev),
        history: { ...state.history, [active.id]: { past: hist.past.slice(0, -1), future: [active, ...hist.future] } },
      };
    }
    case 'redo': {
      const [nextWs, ...rest] = hist.future;
      if (!nextWs) return state;
      return {
        ...state,
        workspaces: replaceActive(state, nextWs),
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
  }
}

export interface DispatchResult {
  ok: boolean;
  error?: string;
}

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
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [state, send] = useReducer(reducer, undefined, load);
  const active = state.workspaces.find((w) => w.id === state.activeId) ?? state.workspaces[0];
  const hist = state.history[active.id];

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
      try {
        let next = active;
        for (const a of actions) next = applyAction(next, a, getPanelType);
        const entries = actions.map((a) => ({ at: next.updatedAt, source, workspaceId: active.id, action: a }));
        send({ kind: 'apply', next, entries });
        return { ok: true };
      } catch (e) {
        if (e instanceof WorkspaceActionError) return { ok: false, error: e.message };
        throw e;
      }
    },
    [active],
  );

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
    }),
    [state.workspaces, state.log, active, hist, dispatch],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
