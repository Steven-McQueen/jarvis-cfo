import { useState } from 'react';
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
import { WorkspaceProvider, useWorkspace } from '@/workspace/WorkspaceContext';
import { TEMPLATES } from '@/workspace/templates';
import { CopilotReply } from '@/workspace/copilot/CopilotReply';
import { useCopilot, type CopilotMode } from '@/workspace/copilot/useCopilot';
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
        {workspaces.map((w) => (
          <button
            key={w.id}
            type="button"
            role="tab"
            aria-selected={w.id === active.id}
            onClick={() => switchWorkspace(w.id)}
            className={cn(TAB, w.id === active.id ? 'bg-muted text-foreground' : TAB_IDLE)}
          >
            {w.name}
          </button>
        ))}
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger className={ICON_BTN} aria-label="New page" title="New page">
          <Plus className="h-4 w-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="chat-model-menu w-64 p-1">
          <DropdownMenuLabel className="px-2 py-1 text-[0.65rem] uppercase tracking-wider text-[var(--chat-faint)]">
            New page from
          </DropdownMenuLabel>
          {TEMPLATES.map((t) => (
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
  const n = active.panels.length;
  const meta = [
    `${n} ${n === 1 ? 'module' : 'modules'}`,
    active.focusSymbol ? `Following ${active.focusSymbol}` : null,
    `Edited ${timeAgo(active.updatedAt)}`,
  ].filter(Boolean);
  return (
    <div className="mb-8">
      <h2 className="text-[1.7rem] leading-tight text-foreground" style={{ fontFamily: 'var(--font-serif)' }}>
        {active.name}
      </h2>
      {/* Meta line in the Intelligence faint tone: --chat-faint */}
      <p className="mt-1.5 text-[0.8125rem] text-[var(--chat-faint)]" style={{ fontFamily: 'var(--font-sans, Inter, system-ui, sans-serif)' }}>
        {meta.join(' \u00b7 ')}
      </p>
    </div>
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
  const validModel = modelId && models.some((m) => m.model_id === modelId) ? modelId : null;
  const copilot = useCopilot(validModel, mode);

  return (
    <div className="relative flex h-full flex-col bg-background">
      {/* Header copied from the Intelligence Center: serif title, tabs on the right */}
      <div className="flex flex-shrink-0 items-center justify-between gap-4 border-b border-border/50 px-6 pb-3 pt-4">
        <h1 className="shrink-0 text-lg font-semibold text-foreground" style={{ fontFamily: 'var(--font-serif)' }}>
          Workspace
        </h1>
        <WorkspaceTabs />
      </div>

      <div className="flex min-h-0 flex-1">
        <WorkspaceRail className="hidden border-r border-border/50 lg:flex" />

        <div className="flex min-w-0 flex-1 flex-col">
          {/* The only scrolling area on the page */}
          <div className="min-h-0 flex-1 overflow-y-auto scrollbar-slim">
            <div className="mx-auto w-full max-w-[64rem] px-6 pb-10 pt-8">
              <PageHeading />
              <AiReviewBar />
              <WorkspaceGrid />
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
                setReplyOpen(true);
                copilot.send(text);
              }}
              onStop={copilot.stop}
            />
          </div>
        </div>
      </div>
    </div>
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
