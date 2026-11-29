import { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Redo2, Undo2 } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { WorkspaceComposer } from '@/workspace/WorkspaceComposer';
import { WorkspaceGrid } from '@/workspace/WorkspaceGrid';
import { WorkspaceRail } from '@/workspace/WorkspaceRail';
import { WorkspaceHistory } from '@/workspace/WorkspaceHistory';
import { WorkspaceProvider, useWorkspace } from '@/workspace/WorkspaceContext';
import { AskContext, useAsk, type AskApi } from '@/workspace/AskContext';
import { TEMPLATES } from '@/workspace/templates';
import { CopilotReply } from '@/workspace/copilot/CopilotReply';
import { useCopilot, type CopilotMode, type SendOptions } from '@/workspace/copilot/useCopilot';
import { useComposerChatModels } from '@/hooks/useComposerChatModels';

const MODEL_KEY = 'alphastream.copilot.model';
const MODE_KEY = 'alphastream.copilot.mode';

function readPref(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writePref(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Preferences are a convenience; the page works without them.
  }
}

/** Shown while the AI has unreviewed changes on this page. */
function AiReviewBar() {
  const { aiReview, keepAiChanges, undoAiChanges } = useWorkspace();
  if (!aiReview) return null;
  return (
    // Composer surface from the Intelligence Center: --chat-surface-up, --chat-border; AI accent --chat-accent
    <div
      className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-[var(--chat-border)] bg-[var(--chat-surface-up)] px-4 py-2.5 text-[0.8125rem] text-[var(--chat-text)]"
      role="status"
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: 'var(--chat-accent)' }} />
      <span>
        The AI made {aiReview.count} {aiReview.count === 1 ? 'change' : 'changes'} to this page.
      </span>
      <div className="ml-auto flex gap-1.5">
        <button type="button" onClick={undoAiChanges} className="chat-suggest-row rounded-lg px-3 py-1 text-xs">
          Undo all
        </button>
        <button
          type="button"
          onClick={keepAiChanges}
          className="rounded-lg px-3 py-1 text-xs font-medium"
          // Same green as the composer's send button: --chat-send, --chat-send-fg
          style={{ background: 'var(--chat-send)', color: 'var(--chat-send-fg)' }}
        >
          Keep
        </button>
      </div>
    </div>
  );
}

/** Intelligence Center tab style: --muted and --muted-foreground tokens from index.css. */
const TAB = 'whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-colors';
const TAB_IDLE = 'text-muted-foreground hover:bg-muted/60 hover:text-foreground';
const ICON_BTN = 'rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground disabled:opacity-40';

function WorkspaceTabs() {
  const { workspaces, active, switchWorkspace, createWorkspace, undo, redo, canUndo, canRedo } = useWorkspace();

  return (
    <div className="flex min-w-0 items-center gap-1">
      <div className="flex min-w-0 items-center gap-1 overflow-x-auto" role="tablist" aria-label="Workspace pages">
        {/* Dashboards get tabs; pages built from a goal live in the history on the left */}
        {workspaces.filter((w) => !w.goal || w.id === active.id).map((w) => (
          <button
            key={w.id}
            type="button"
            role="tab"
            aria-selected={w.id === active.id}
            onClick={() => switchWorkspace(w.id)}
            className={cn(TAB, w.id === active.id ? 'bg-muted text-foreground' : TAB_IDLE)}
          >
            {w.goal ? (w.name.length > 28 ? `${w.name.slice(0, 26)}...` : w.name) : w.name}
          </button>
        ))}
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger className={ICON_BTN} aria-label="New page from a template" title="New page from a template">
          <Plus className="h-4 w-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="chat-model-menu w-64 p-1">
          <DropdownMenuItem
            onSelect={() => createWorkspace('blank', 'New page')}
            className="chat-model-menu-item flex-col items-start gap-0.5 rounded-md px-2 py-1.5"
          >
            <span className="text-[0.8125rem]">Ask the AI to build a page</span>
            <span className="text-[0.7rem] text-[var(--chat-faint)]">Start from a question; the AI plans and builds it.</span>
          </DropdownMenuItem>
          <DropdownMenuLabel className="px-2 pb-1 pt-2 text-[0.65rem] uppercase tracking-wider text-[var(--chat-faint)]">
            Or start from
          </DropdownMenuLabel>
          {TEMPLATES.filter((t) => t.key !== 'blank').map((t) => (
            <DropdownMenuItem
              key={t.key}
              onSelect={() => createWorkspace(t.key)}
              className="chat-model-menu-item flex-col items-start gap-0.5 rounded-md px-2 py-1.5"
            >
              <span className="text-[0.8125rem]">{t.name}</span>
              <span className="text-[0.7rem] text-[var(--chat-faint)]">{t.description}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <span className="mx-1 h-4 w-px bg-border" aria-hidden />
      <button type="button" onClick={undo} disabled={!canUndo} aria-label="Undo" title="Undo" className={ICON_BTN}>
        <Undo2 className="h-4 w-4" />
      </button>
      <button type="button" onClick={redo} disabled={!canRedo} aria-label="Redo" title="Redo" className={ICON_BTN}>
        <Redo2 className="h-4 w-4" />
      </button>
    </div>
  );
}

function timeAgo(iso: string): string {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (!Number.isFinite(mins) || mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric' });
}

/** The page title block, like the opening of a report. */
function PageHeading() {
  const { active } = useWorkspace();
  const { ask, busy } = useAsk();
  const n = active.panels.length;
  if (!n && !active.goal) return null;
  const meta = [
    active.goal ? (active.lastRunAt ? `AI checked ${timeAgo(active.lastRunAt)}` : 'Built with the AI') : null,
    `${n} ${n === 1 ? 'module' : 'modules'}`,
    active.focusSymbol ? `Following ${active.focusSymbol}` : null,
    `Edited ${timeAgo(active.updatedAt)}`,
  ].filter(Boolean);
  return (
    <div className="mb-8">
      <h2 className="text-[1.7rem] leading-tight text-foreground" style={{ fontFamily: 'var(--font-serif)' }}>
        {active.goal ?? active.name}
      </h2>
      {/* Meta line in the Intelligence faint tone: --chat-faint */}
      <p className="mt-1.5 flex flex-wrap items-center gap-x-3 text-[0.8125rem] text-[var(--chat-faint)]" style={{ fontFamily: 'var(--font-sans, Inter, system-ui, sans-serif)' }}>
        <span>{meta.join(' \u00b7 ')}</span>
        {active.goal && (
          <button
            type="button"
            disabled={busy}
            onClick={() => ask(refreshPrompt(active.goal!, active.lastRunAt), { mode: 'build', label: 'Checked what changed' })}
            className="text-[var(--chat-muted)] underline-offset-4 hover:text-[var(--chat-text)] hover:underline disabled:opacity-40"
          >
            Check for changes
          </button>
        )}
      </p>
    </div>
  );
}


const EXAMPLE_GOALS = [
  'Is NVDA still worth owning at this price?',
  'Compare the big cloud companies on growth and margins',
  'What moved the market this week, and why?',
  'Due diligence on AAPL before earnings',
];

/** A blank page: ask what the user wants to understand, the way the Intelligence chat opens. */
function StartFromGoal({ onGoal }: { onGoal: (goal: string) => void }) {
  return (
    <div className="flex flex-col items-center px-2 pt-[12vh] text-center">
      <h2 className="text-[1.7rem] leading-tight text-foreground" style={{ fontFamily: 'var(--font-serif)' }}>
        What do you want to understand?
      </h2>
      {/* Intelligence empty-state tones: --chat-muted, --chat-faint */}
      <p className="mt-2 max-w-[34rem] text-[0.875rem] text-[var(--chat-muted)]">
        Ask a question below. The AI plans the page, pulls the data and builds the charts, tables and write-up
        here while you watch. You can change or undo anything it does.
      </p>
      <div className="mt-6 flex max-w-[40rem] flex-wrap justify-center gap-2">
        {EXAMPLE_GOALS.map((g) => (
          <button key={g} type="button" onClick={() => onGoal(g)} className="chat-suggest-row rounded-full px-3 py-1.5 text-[0.8125rem]">
            {g}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Next steps the AI offered; one click hands them back to it in Build mode. */
function Suggestions() {
  const { active, dismissSuggestion } = useWorkspace();
  const { ask, prefill, busy } = useAsk();
  const items = active.suggestions ?? [];
  if (!items.length) return null;
  return (
    <div className="mt-8 space-y-2">
      {items.map((sg) => (
        // Dashed outline like a module that is not there yet: --chat-border, AI dot --chat-accent
        <div key={sg.id} className="flex items-center gap-3 rounded-xl border border-dashed border-[var(--chat-border)] px-4 py-3 text-[0.8125rem]">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: 'var(--chat-accent)' }} />
          <span className="min-w-0 flex-1 text-[var(--chat-muted)]">
            Suggested next: <span className="text-[var(--chat-text)]">{sg.label}</span>
          </span>
          <button type="button" onClick={() => dismissSuggestion(sg.id)} className="chat-suggest-row rounded-lg px-3 py-1 text-xs">
            Not now
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              dismissSuggestion(sg.id);
              if (!ask(sg.request, { mode: 'build' })) prefill(sg.request);
            }}
            className="rounded-lg px-3 py-1 text-xs font-medium disabled:opacity-40"
            // Same green as the composer's send button: --chat-send, --chat-send-fg
            style={{ background: 'var(--chat-send)', color: 'var(--chat-send-fg)' }}
          >
            Add
          </button>
        </div>
      ))}
    </div>
  );
}

/** Shown at the end of the page while the AI is adding to it. */
function BuildingCard() {
  const { busy, live } = useAsk();
  if (!busy) return null;
  return (
    <div className="mt-8 rounded-xl border border-dashed border-[var(--chat-border-h)] px-4 py-4" role="status">
      <p className="text-[0.65rem] uppercase tracking-[0.1em] text-[var(--chat-faint)]">Working</p>
      <p className="mt-1 text-[0.8125rem] text-[var(--chat-muted)]">{live ?? 'Thinking'}...</p>
      {/* Placeholder lines in the composer tone: --chat-surface-up */}
      <div className="mt-3 h-2 w-2/3 animate-pulse rounded bg-[var(--chat-surface-up)]" />
      <div className="mt-2 h-2 w-2/5 animate-pulse rounded bg-[var(--chat-surface-up)]" />
    </div>
  );
}

function refreshPrompt(goal: string, lastRunAt?: string | null): string {
  const since = lastRunAt ? new Date(lastRunAt).toLocaleString() : 'it was built';
  return (
    `This page answers "${goal}". It was last updated ${lastRunAt ? `on ${since}` : `when ${since}`}. ` +
    'Check what has changed since then with the data tools. Put a short section titled "Since you last looked" ' +
    'at position 1 with the changes and anything unusual (remove the old one first if there is one), update the ' +
    'answer section if its conclusion changed, and leave the other modules alone. If nothing material changed, ' +
    'say so in that section in one line.'
  );
}

/** Pages with a goal are checked again when opened, at most this often. */
const REFRESH_AFTER_MS = 60 * 60 * 1000;
/** Autopilot takes at most this many of the AI's own suggestions in a row. */
const AUTOPILOT_ROUNDS = 3;

function goalPrompt(goal: string): string {
  return (
    `Build this page to answer: "${goal}". Start with a short section giving the answer in two or three ` +
    'sentences, then add the evidence as charts, tables and key numbers, each with a one-line caption. ' +
    'Finish by suggesting one or two next steps.'
  );
}

function WorkspaceBody() {
  const { models } = useComposerChatModels();
  // No built-in default model: the user picks one, and the choice is remembered.
  const [modelId, setModelId] = useState<string | null>(() => readPref(MODEL_KEY));
  const [mode, setMode] = useState<CopilotMode>(() => {
    const saved = readPref(MODE_KEY);
    return saved === 'ask' || saved === 'guide' || saved === 'build' ? saved : 'guide';
  });
  const [replyOpen, setReplyOpen] = useState(true);
  const [prefill, setPrefill] = useState<{ text: string; n: number } | null>(null);
  const validModel = modelId && models.some((m) => m.model_id === modelId) ? modelId : null;
  const copilot = useCopilot(validModel, mode);
  const { active, setGoal } = useWorkspace();
  const isBlank = !active.panels.length && !active.goal;

  const askApi = useMemo<AskApi>(
    () => ({
      ask: (text: string, opts?: SendOptions) => {
        if (!validModel) return false;
        setReplyOpen(true);
        copilot.send(text, opts);
        return true;
      },
      prefill: (text: string) => setPrefill((p) => ({ text, n: (p?.n ?? 0) + 1 })),
      busy: copilot.isGenerating,
      live: copilot.activity,
    }),
    [validModel, copilot],
  );

  // Keep this page up to date: when a page with a goal is opened and the AI has not
  // looked at it for a while, it checks what changed. Only with a model the user chose.
  const { updateMeta } = useWorkspace();
  const checkedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!active.goal || active.autoRefresh === false || !validModel || copilot.isGenerating) return;
    if (checkedRef.current.has(active.id) || !active.panels.length) return;
    const last = active.lastRunAt ? new Date(active.lastRunAt).getTime() : 0;
    if (Date.now() - last < REFRESH_AFTER_MS) return;
    checkedRef.current.add(active.id);
    askApi.ask(refreshPrompt(active.goal, active.lastRunAt), { mode: 'build', label: 'Checked what changed since your last visit' });
  }, [active.id, active.goal, active.autoRefresh, active.lastRunAt, active.panels.length, validModel, copilot.isGenerating, askApi]);

  // Autopilot: when the AI finishes and has suggested a next step, take it, a few rounds at most.
  const roundsRef = useRef(0);
  const wasBusy = useRef(false);
  useEffect(() => {
    const finished = wasBusy.current && !copilot.isGenerating;
    wasBusy.current = copilot.isGenerating;
    if (!finished || !active.autopilot || copilot.error) return;
    const next = active.suggestions?.[0];
    if (!next || roundsRef.current >= AUTOPILOT_ROUNDS) {
      roundsRef.current = 0;
      return;
    }
    roundsRef.current += 1;
    updateMeta((w) => ({ suggestions: (w.suggestions ?? []).filter((x) => x.id !== next.id) }));
    askApi.ask(next.request, { mode: 'build', label: `Autopilot: ${next.label}` });
  }, [copilot.isGenerating, copilot.error, active.autopilot, active.suggestions, askApi, updateMeta]);

  /** On a blank page, a question becomes the page's goal and the AI builds it. */
  const startGoal = (goal: string) => {
    if (!validModel) {
      askApi.prefill(goal);
      return;
    }
    setGoal(goal);
    askApi.ask(goalPrompt(goal), { mode: 'build', label: 'Planned and built the page' });
  };

  return (
    <AskContext.Provider value={askApi}>
    <div className="relative flex h-full flex-col bg-background">
      {/* Header copied from the Intelligence Center: serif title, tabs on the right */}
      <div className="flex flex-shrink-0 items-center justify-between gap-4 border-b border-border/50 px-6 pb-3 pt-4">
        <h1 className="shrink-0 text-lg font-semibold text-foreground" style={{ fontFamily: 'var(--font-serif)' }}>
          Workspace
        </h1>
        <WorkspaceTabs />
      </div>

      <div className="flex min-h-0 flex-1">
        <WorkspaceHistory className="hidden border-r border-border/50 lg:flex" />

        <div className="flex min-w-0 flex-1 flex-col">
          {/* The only scrolling area on the page */}
          <div className="min-h-0 flex-1 overflow-y-auto scrollbar-slim">
            <div className="mx-auto w-full max-w-[64rem] px-6 pb-10 pt-8">
              {isBlank && !copilot.isGenerating ? (
                <StartFromGoal onGoal={startGoal} />
              ) : (
                <>
                  <PageHeading />
                  <AiReviewBar />
                  {active.panels.length > 0 && <WorkspaceGrid />}
                  <BuildingCard />
                  <Suggestions />
                </>
              )}
            </div>
          </div>

          <div className="mx-auto w-full max-w-[48rem] shrink-0 px-6 pb-4 pt-2">
            {replyOpen && (
              <CopilotReply
                messages={copilot.messages}
                isGenerating={copilot.isGenerating}
                activity={copilot.activity}
                error={copilot.error}
                onClear={copilot.clear}
                onClose={() => setReplyOpen(false)}
              />
            )}
            <WorkspaceComposer
              modelId={validModel}
              onModelChange={(id) => {
                setModelId(id);
                writePref(MODEL_KEY, id);
              }}
              mode={mode}
              onModeChange={(m) => {
                setMode(m);
                writePref(MODE_KEY, m);
              }}
              isGenerating={copilot.isGenerating}
              onAsk={(text) => {
                // Anything the user asks starts a fresh autopilot budget.
                roundsRef.current = 0;
                if (isBlank) startGoal(text);
                else askApi.ask(text);
              }}
              onStop={copilot.stop}
              placeholder={isBlank ? 'Ask a question, and the AI builds this page to answer it' : undefined}
              prefill={prefill}
            />
          </div>
        </div>
        <WorkspaceRail className="hidden border-l border-border/50 xl:flex" />
      </div>
    </div>
    </AskContext.Provider>
  );
}

/**
 * Workspace: pages of modules the user and the AI build together, laid out
 * like the Intelligence Center. Tabs on top, the modules of this page on
 * the left, one scrolling column in the middle and one input at the bottom.
 * Every change is a workspace action, the same vocabulary the AI uses.
 */
export default function Workspace() {
  return (
    <WorkspaceProvider>
      <WorkspaceBody />
    </WorkspaceProvider>
  );
}
