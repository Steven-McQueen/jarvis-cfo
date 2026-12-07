import { useCallback, useEffect, useState, type DragEvent } from 'react';
import { Check, Plus, X } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { API_BASE_URL } from '@/config/api';
import { cn } from '@/lib/utils';
import { getPanelType, listAddablePanelTypes } from './registry';
import { useWorkspace } from './WorkspaceContext';
import { useAsk } from './AskContext';
import { StockBox } from './StockBox';

/*
 * The Workspace's left rail, built like the Intelligence Center's chat
 * history rail: quiet labels, muted rows, the surface-up tone on hover.
 * Tokens: --chat-faint, --chat-muted, --chat-text, --chat-surface-up and
 * --chat-accent from index.css.
 */

const LABEL = 'px-3 pb-1.5 pt-5 text-[0.8125rem] font-medium text-[var(--chat-muted)]';
const ROW =
  'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[0.8125rem] text-[var(--chat-muted)] transition-colors hover:bg-[var(--chat-surface-up)] hover:text-[var(--chat-text)]';

function AddModule() {
  const { dispatch } = useWorkspace();
  const types = listAddablePanelTypes();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={cn(ROW, 'font-medium')}>
        <Plus className="h-4 w-4" />
        Add module
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="chat-model-menu max-h-[28rem] w-72 overflow-y-auto p-1">
        {types.map((t, i) => (
          <div key={t.type}>
            {i > 0 && t.usesSymbol && !types[i - 1].usesSymbol && <DropdownMenuSeparator className="my-1" />}
            <DropdownMenuItem
              onSelect={() => {
                const r = dispatch({ type: 'add_panel', panelType: t.type });
                if (r.ok) {
                  // The new module is last; bring it into view once it has rendered.
                  window.setTimeout(() => {
                    const all = document.querySelectorAll('[data-panel-id]');
                    all[all.length - 1]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }, 50);
                }
              }}
              className="chat-model-menu-item flex-col items-start gap-0.5 rounded-md px-2 py-1.5"
            >
              <span className="text-[0.8125rem]">{t.label}</span>
              <span className="text-[0.7rem] text-[var(--chat-faint)]">{t.description}</span>
            </DropdownMenuItem>
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function clock(iso: string): string {
  const d = new Date(iso);
  const today = new Date().toDateString() === d.toDateString();
  return today
    ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

const SHOWN_STEPS = 12;

export function Toggle({ label, hint, on, onChange }: { label: string; hint: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      title={hint}
      onClick={() => onChange(!on)}
      className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-left text-[0.75rem] text-[var(--chat-muted)] hover:bg-[var(--chat-surface-up)] hover:text-[var(--chat-text)]"
    >
      <span>{label}</span>
      {/* Switch track: on in the text tone (--chat-text), off the composer surface (--chat-surface-up); green stays for gains */}
      <span
        className="relative h-4 w-7 shrink-0 rounded-full border border-[var(--chat-border)] transition-colors"
        style={{ background: on ? 'var(--chat-text)' : 'var(--chat-surface-up)' }}
      >
        <span
          className="absolute top-[1px] h-3 w-3 rounded-full transition-[left] duration-150"
          style={{ left: on ? 13 : 1, background: on ? 'var(--chat-bg)' : 'var(--chat-faint)' }}
        />
      </span>
    </button>
  );
}

/** The AI's plan for its current or last piece of work, ticked off live. */
function Plan() {
  const { active } = useWorkspace();
  const plan = active.plan ?? [];
  if (!plan.length) return null;
  const done = plan.filter((st) => st.status === 'done').length;
  return (
    <section aria-label="The AI's plan">
      <p className={LABEL}>
        Plan, {done} of {plan.length} done
      </p>
      <ol className="space-y-1.5 px-3">
        {plan.map((st, i) => (
          <li key={i} className="flex items-start gap-2 text-[0.78rem] leading-snug">
            {st.status === 'done' ? (
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--chat-muted)]" />
            ) : st.status === 'running' ? (
              <span
                className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-[1.5px]"
                style={{ borderColor: 'var(--chat-accent)', borderTopColor: 'transparent' }}
              />
            ) : (
              <span
                className="mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border border-[var(--chat-border-h)] text-[0.55rem] tabular-nums text-[var(--chat-faint)]"
              >
                {i + 1}
              </span>
            )}
            <span
              className={cn(
                st.status === 'running' ? 'text-[var(--chat-text)]' : 'text-[var(--chat-muted)]',
                st.status === 'skipped' && 'line-through opacity-60',
              )}
            >
              {st.text}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Next steps the AI offered; one click hands them back to it. */
function Suggested() {
  const { active, dismissSuggestion } = useWorkspace();
  const { ask, prefill, busy } = useAsk();
  const items = active.suggestions ?? [];
  if (!items.length) return null;
  return (
    <section aria-label="Suggested next steps" className="px-3 pt-4">
      <p className="text-[0.75rem] text-[var(--chat-faint)]">Suggested</p>
      {items.map((sg) => (
        <div key={sg.id} className="mt-1.5">
          <p className="text-[0.8125rem] leading-snug text-[var(--chat-text)]">{sg.label}</p>
          <div className="mt-1.5 flex gap-1.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                dismissSuggestion(sg.id);
                if (!ask(sg.request, { mode: 'build' })) prefill(sg.request);
              }}
              className="rounded-md border border-[var(--chat-border-h)] px-2.5 py-1 text-[0.75rem] text-[var(--chat-text)] transition-colors hover:bg-[var(--chat-surface-up)] disabled:opacity-40"
            >
              Add it
            </button>
            <button
              type="button"
              onClick={() => dismissSuggestion(sg.id)}
              className="rounded-md px-2.5 py-1 text-[0.75rem] text-[var(--chat-muted)] transition-colors hover:text-[var(--chat-text)]"
            >
              Not now
            </button>
          </div>
        </div>
      ))}
    </section>
  );
}

/** The research agent that owns this report: what it is doing, its plan and what it changed. */
function AgentColumn() {
  const { active } = useWorkspace();
  const { busy, live } = useAsk();
  const [all, setAll] = useState(false);
  const entries = active.activity ?? [];
  const shown = (all ? entries : entries.slice(-SHOWN_STEPS)).slice().reverse();
  const status = busy
    ? `${live ?? 'Thinking'}...`
    : active.goal && active.autoRefresh !== false
      ? 'Keeping this report up to date. It checks the data when you open the page.'
      : active.goal
        ? 'Idle. Ask below to update or extend this report.'
        : 'Ask below and the agent builds or changes this page.';

  return (
    <section aria-label="Research agent">
      <p className="px-3 pt-5 text-[0.8125rem] font-medium text-[var(--chat-text)]">Research agent</p>
      {/* The agent's own voice in the AI accent, --chat-accent */}
      <p className="px-3 pt-1 text-[0.8125rem] leading-snug" style={{ color: busy ? 'var(--chat-accent)' : 'var(--chat-muted)' }}>
        {status}
      </p>
      <Plan />
      <Suggested />
      {entries.length > 0 && (
        <ol className="ml-4 mt-4 border-l border-[var(--chat-border-h)] pl-4" aria-label="What the agent did">
          {shown.map((e, i) => (
            <li key={i} className="relative pb-3">
              <span
                aria-hidden
                className="absolute -left-[20.5px] top-[5px] h-[7px] w-[7px] rounded-full border"
                style={
                  e.kind === 'request'
                    ? { borderColor: 'var(--chat-accent)', background: 'var(--chat-accent)' }
                    : { borderColor: 'var(--chat-faint)', background: 'var(--chat-bg)' }
                }
              />
              <time className="block text-[0.72rem] tabular-nums text-[var(--chat-faint)]">{clock(e.at)}</time>
              <p className={cn('text-[0.8125rem] leading-snug', e.ok ? 'text-[var(--chat-text)]' : 'text-negative')}>
                {e.text.length > 110 ? `${e.text.slice(0, 108)}...` : e.text}
              </p>
            </li>
          ))}
          {entries.length > SHOWN_STEPS && !all && (
            <li>
              <button type="button" onClick={() => setAll(true)} className="text-[0.75rem] text-[var(--chat-faint)] hover:text-[var(--chat-text)]">
                Show {entries.length - SHOWN_STEPS} earlier
              </button>
            </li>
          )}
        </ol>
      )}
    </section>
  );
}

function OnThisPage() {
  const { active, dispatch, highlight } = useWorkspace();
  const [dragId, setDragId] = useState<string | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  const onDrop = (e: DragEvent, index: number) => {
    e.preventDefault();
    if (dragId) dispatch({ type: 'move_panel', panelId: dragId, toIndex: index });
    setDragId(null);
    setOverIndex(null);
  };

  return (
    <>
      <p className={LABEL}>Sections</p>
      {active.panels.length === 0 && <p className="px-3 py-1 text-xs text-[var(--chat-faint)]">No modules yet</p>}
      <ol className="space-y-0.5">
        {active.panels.map((p, i) => {
          const type = getPanelType(p.type);
          const pinned = typeof p.props.symbol === 'string' ? (p.props.symbol as string) : null;
          const symbol = type?.usesSymbol ? pinned ?? active.focusSymbol : null;
          return (
            <li
              key={p.id}
              draggable
              onDragStart={(e) => {
                setDragId(p.id);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', p.id);
              }}
              onDragOver={(e) => {
                if (!dragId) return;
                e.preventDefault();
                if (overIndex !== i) setOverIndex(i);
              }}
              onDrop={(e) => onDrop(e, i)}
              onDragEnd={() => {
                setDragId(null);
                setOverIndex(null);
              }}
              className={cn(
                'rounded-lg',
                overIndex === i && dragId !== p.id && 'shadow-[inset_0_2px_0_var(--chat-accent)]',
                dragId === p.id && 'opacity-50',
              )}
            >
              <button
                type="button"
                title="Click to go there, drag to reorder"
                onClick={() =>
                  document.getElementById(`module-${p.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
                className={cn(ROW, 'cursor-grab py-1.5 active:cursor-grabbing', highlight?.panelId === p.id && 'text-[var(--chat-text)]')}
              >
                <span className="w-4 shrink-0 text-[0.7rem] tabular-nums text-[var(--chat-faint)]">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate">{p.title ?? type?.label ?? p.type}</span>
                {symbol && !p.title && <span className="shrink-0 text-[0.7rem] text-[var(--chat-faint)]">{symbol}</span>}
              </button>
            </li>
          );
        })}
      </ol>
    </>
  );
}

interface InboxItem {
  id: string;
  title: string;
  text: string;
  source: string;
  createdAt: string;
}

const POLL_MS = 30_000;

/**
 * Notes that scheduled jobs left for the Workspace. Nothing is placed on the
 * page until the user says so; placing is an AI change, so Keep and Undo all
 * still apply.
 */
function FromScheduledJobs() {
  const { dispatch } = useWorkspace();
  const [items, setItems] = useState<InboxItem[]>([]);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/workspace/inbox`);
      if (!res.ok) return;
      const data = (await res.json()) as { items?: InboxItem[] };
      setItems(Array.isArray(data.items) ? data.items : []);
    } catch {
      // The inbox is a bonus; the workspace works without it.
    }
  }, []);

  useEffect(() => {
    load();
    const timer = window.setInterval(load, POLL_MS);
    return () => window.clearInterval(timer);
  }, [load]);

  const remove = async (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
    try {
      await fetch(`${API_BASE_URL}/api/workspace/inbox/${encodeURIComponent(id)}`, { method: 'DELETE' });
    } catch {
      // If the delete missed, the item comes back on the next refresh.
    }
  };

  const place = (item: InboxItem) => {
    const r = dispatch({ type: 'add_panel', panelType: 'note', props: { text: item.text }, title: item.title }, 'ai');
    if (r.ok) remove(item.id);
  };

  if (!items.length) return null;

  return (
    <section aria-label="Results from scheduled jobs">
      <p className={LABEL}>From scheduled jobs</p>
      <ul className="space-y-0.5">
        {items.map((item) => (
          <li key={item.id} className="group rounded-lg px-3 py-2 transition-colors hover:bg-[var(--chat-surface-up)]">
            <div className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: 'var(--chat-accent)' }} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.8125rem] font-medium text-[var(--chat-text)]">{item.title}</p>
                <p className="line-clamp-2 text-[0.7rem] text-[var(--chat-faint)]">{item.text}</p>
                <button
                  type="button"
                  onClick={() => place(item)}
                  className="mt-1 text-[0.7rem] font-medium text-[var(--chat-muted)] hover:text-[var(--chat-text)]"
                >
                  Add to page
                </button>
              </div>
              <button
                type="button"
                onClick={() => remove(item.id)}
                className="shrink-0 rounded p-0.5 text-[var(--chat-faint)] opacity-0 transition-opacity hover:text-[var(--chat-text)] focus:opacity-100 group-hover:opacity-100"
                aria-label={`Dismiss ${item.title}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function WorkspaceRail({ className }: { className?: string }) {
  const { active } = useWorkspace();
  return (
    <aside
      className={cn('flex h-full w-[20rem] shrink-0 flex-col overflow-y-auto px-3 pb-6 pt-4 scrollbar-slim', className)}
      style={{ fontFamily: 'var(--font-sans, Inter, system-ui, sans-serif)' }}
      aria-label="Ticker and research agent"
    >
      {active.focusSymbol && <StockBox symbol={active.focusSymbol} />}
      <AgentColumn />
      <OnThisPage />
      <div className="pt-2">
        <AddModule />
      </div>
      <FromScheduledJobs />
    </aside>
  );
}
