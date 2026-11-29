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

/*
 * The Workspace's left rail, built like the Intelligence Center's chat
 * history rail: quiet labels, muted rows, the surface-up tone on hover.
 * Tokens: --chat-faint, --chat-muted, --chat-text, --chat-surface-up and
 * --chat-accent from index.css.
 */

const LABEL = 'px-3 pb-1.5 pt-4 text-[0.65rem] uppercase tracking-[0.1em] text-[var(--chat-faint)]';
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

function Toggle({ label, hint, on, onChange }: { label: string; hint: string; on: boolean; onChange: (v: boolean) => void }) {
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
      {/* Switch track: on uses the send green (--chat-send), off the composer surface (--chat-surface-up) */}
      <span
        className="relative h-4 w-7 shrink-0 rounded-full border border-[var(--chat-border)] transition-colors"
        style={{ background: on ? 'var(--chat-send)' : 'var(--chat-surface-up)' }}
      >
        <span
          className="absolute top-[1px] h-3 w-3 rounded-full transition-all"
          style={{ left: on ? 13 : 1, background: on ? 'var(--chat-send-fg)' : 'var(--chat-faint)' }}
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
        Plan &middot; {done} of {plan.length}
      </p>
      <ol className="space-y-1.5 px-3">
        {plan.map((st, i) => (
          <li key={i} className="flex items-start gap-2 text-[0.78rem] leading-snug">
            {st.status === 'done' ? (
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-positive" />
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

/** The page's goal, its settings and what the AI has done on it, newest at the bottom. */
function GoalAndActivity() {
  const { active, updateMeta } = useWorkspace();
  const { busy, live } = useAsk();
  const [all, setAll] = useState(false);
  const entries = active.activity ?? [];
  const shown = all ? entries : entries.slice(-SHOWN_STEPS);

  return (
    <>
      {active.goal && (
        <>
          <p className={LABEL}>Goal</p>
          <p className="px-3 text-[0.8125rem] leading-relaxed text-[var(--chat-text)]">{active.goal}</p>
          <div className="mt-2 space-y-0.5">
            <Toggle
              label="Keep up to date"
              hint="When you open this page, the AI checks what changed and adds a Since you last looked section."
              on={active.autoRefresh !== false}
              onChange={(v) => updateMeta(() => ({ autoRefresh: v }))}
            />
            <Toggle
              label="Autopilot"
              hint="The AI works through its own suggested next steps, up to 3 rounds, without waiting for you."
              on={!!active.autopilot}
              onChange={(v) => updateMeta(() => ({ autopilot: v }))}
            />
          </div>
        </>
      )}
      <Plan />
      {(entries.length > 0 || busy) && (
        <section aria-label="What the AI did on this page">
          <p className={LABEL}>Agent activity</p>
          {entries.length > shown.length && (
            <button type="button" onClick={() => setAll(true)} className="px-3 pb-1 text-[0.7rem] text-[var(--chat-faint)] hover:text-[var(--chat-text)]">
              Show {entries.length - shown.length} earlier
            </button>
          )}
          <ol className="space-y-1 px-3">
            {shown.map((e, i) =>
              e.kind === 'request' ? (
                <li key={i} className="pt-1.5 text-[0.72rem] leading-snug text-[var(--chat-faint)]">
                  <span className="tabular-nums">{clock(e.at)}</span> &middot; {e.text.length > 70 ? `${e.text.slice(0, 68)}...` : e.text}
                </li>
              ) : (
                <li key={i} className="flex items-start gap-1.5 text-[0.75rem] leading-snug text-[var(--chat-muted)]">
                  {e.ok ? (
                    // Done steps in the gains colour (--positive); failed ones in --negative
                    <Check className="mt-0.5 h-3 w-3 shrink-0 text-positive" />
                  ) : (
                    <X className="mt-0.5 h-3 w-3 shrink-0 text-negative" />
                  )}
                  <span className="min-w-0">{e.text}</span>
                </li>
              ),
            )}
            {busy && (
              <li className="flex items-start gap-1.5 text-[0.75rem] leading-snug text-[var(--chat-text)]">
                {/* Working indicator in the AI accent, --chat-accent */}
                <span
                  className="mt-0.5 h-3 w-3 shrink-0 animate-spin rounded-full border-[1.5px] border-t-transparent"
                  style={{ borderColor: 'var(--chat-accent)', borderTopColor: 'transparent' }}
                />
                <span className="min-w-0">{live ?? 'Thinking'}...</span>
              </li>
            )}
          </ol>
        </section>
      )}
    </>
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
      <p className={LABEL}>On this page</p>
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
  return (
    <aside
      className={cn('flex h-full w-[14.5rem] shrink-0 flex-col overflow-y-auto px-2 pb-4 pt-3 scrollbar-slim', className)}
      style={{ fontFamily: 'var(--font-sans, Inter, system-ui, sans-serif)' }}
      aria-label="Workspace modules"
    >
      <AddModule />
      <GoalAndActivity />
      <OnThisPage />
      <FromScheduledJobs />
    </aside>
  );
}
