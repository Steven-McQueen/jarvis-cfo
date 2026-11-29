import { useState } from 'react';
import { Plus, Redo2, Sparkles, Undo2 } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { CommandBar } from './CommandBar';
import { ReportDocument } from './ReportDocument';
import { InboxBar } from './InboxBar';
import { WorkspaceProvider, useWorkspace } from './WorkspaceContext';
import { listPanelTypes } from './registry';
import { TEMPLATES } from './templates';
import { CopilotDock } from './copilot/CopilotDock';
import { useCopilot, type CopilotMode } from './copilot/useCopilot';
import { useComposerChatModels } from '@/hooks/useComposerChatModels';

const MODEL_KEY = 'alphastream.copilot.model';
const MODE_KEY = 'alphastream.copilot.mode';
const OPEN_KEY = 'alphastream.copilot.open';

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

/** Shown while the AI has unreviewed changes on this workspace. */
function AiReviewBar() {
  const { aiReview, keepAiChanges, undoAiChanges } = useWorkspace();
  if (!aiReview) return null;
  return (
    <div
      className="flex flex-wrap items-center gap-3 rounded-lg border bg-card px-3 py-2 text-sm"
      // AI accent: --chat-accent from index.css
      style={{ borderColor: 'var(--chat-accent)' }}
      role="status"
    >
      <span className="h-2 w-2 rounded-full" style={{ background: 'var(--chat-accent)' }} />
      <span className="text-foreground">
        The copilot made {aiReview.count} {aiReview.count === 1 ? 'change' : 'changes'} to this workspace.
      </span>
      <div className="ml-auto flex gap-2">
        <button
          type="button"
          onClick={undoAiChanges}
          className="rounded-md border border-border px-3 py-1 text-xs text-foreground hover:bg-accent"
        >
          Undo all
        </button>
        <button type="button" onClick={keepAiChanges} className="rounded-md bg-primary px-3 py-1 text-xs text-primary-foreground">
          Keep
        </button>
      </div>
    </div>
  );
}

function ReportTabs() {
  const { workspaces, active, switchWorkspace, createWorkspace, dispatch, undo, redo, canUndo, canRedo } = useWorkspace();

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto" role="tablist">
        {workspaces.map((w) => (
          <button
            key={w.id}
            type="button"
            role="tab"
            aria-selected={w.id === active.id}
            onClick={() => switchWorkspace(w.id)}
            className={cn(
              // Tabs: --primary, --muted-foreground and --accent tokens from index.css
              'whitespace-nowrap rounded-md px-3 py-1.5 text-sm transition-colors',
              w.id === active.id
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
            )}
          >
            {w.name}
          </button>
        ))}
        <DropdownMenu>
          <DropdownMenuTrigger
            className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            aria-label="New report"
          >
            <Plus className="h-4 w-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-64">
            <DropdownMenuLabel>New report</DropdownMenuLabel>
            {TEMPLATES.map((t) => (
              <DropdownMenuItem key={t.key} onSelect={() => createWorkspace(t.key)} className="flex-col items-start">
                <span>{t.name}</span>
                <span className="text-xs text-muted-foreground">{t.description}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="flex items-center gap-1">
        <DropdownMenu>
          <DropdownMenuTrigger className="rounded-md border border-border px-3 py-1.5 text-sm text-foreground hover:bg-accent hover:text-accent-foreground">
            Add module
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="max-h-96 w-72 overflow-y-auto">
            {listPanelTypes().map((t, i) => (
              <div key={t.type}>
                {i > 0 && t.usesSymbol && !listPanelTypes()[i - 1].usesSymbol && <DropdownMenuSeparator />}
                <DropdownMenuItem
                  onSelect={() => dispatch({ type: 'add_panel', panelType: t.type })}
                  className="flex-col items-start"
                >
                  <span>
                    {t.label} <span className="font-mono text-[11px] text-muted-foreground">{t.aliases[0]}</span>
                  </span>
                  <span className="text-xs text-muted-foreground">{t.description}</span>
                </DropdownMenuItem>
              </div>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <button
          type="button"
          onClick={undo}
          disabled={!canUndo}
          aria-label="Undo"
          title="Undo"
          className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground disabled:opacity-40"
        >
          <Undo2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={redo}
          disabled={!canRedo}
          aria-label="Redo"
          title="Redo"
          className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground disabled:opacity-40"
        >
          <Redo2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function ReportBody() {
  const { models } = useComposerChatModels();
  // No built-in default model: the user picks one, and the choice is remembered.
  const [modelId, setModelId] = useState<string | null>(() => readPref(MODEL_KEY));
  const [mode, setMode] = useState<CopilotMode>(() => {
    const saved = readPref(MODE_KEY);
    return saved === 'ask' || saved === 'guide' || saved === 'build' ? saved : 'guide';
  });
  const [open, setOpen] = useState(() => readPref(OPEN_KEY) !== 'false');
  const validModel = modelId && models.some((m) => m.model_id === modelId) ? modelId : null;
  const copilot = useCopilot(validModel, mode);

  const ask = (text: string) => {
    setOpen(true);
    writePref(OPEN_KEY, 'true');
    copilot.send(text);
  };

  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto xl:flex-row xl:overflow-hidden">
      <div className="min-w-0 flex-1 space-y-4 px-6 py-4 xl:overflow-y-auto">
        <ReportTabs />
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <CommandBar onAsk={ask} />
          </div>
          {!open && (
            <button
              type="button"
              onClick={() => {
                setOpen(true);
                writePref(OPEN_KEY, 'true');
              }}
              className="flex h-10 items-center gap-1.5 rounded-lg border border-border px-3 text-sm text-foreground hover:bg-accent"
            >
              <Sparkles className="h-4 w-4" style={{ color: 'var(--chat-accent)' }} /> Copilot
            </button>
          )}
        </div>
        <AiReviewBar />
        <InboxBar />
        <div className="pt-4">
          <ReportDocument />
        </div>
      </div>
      {open && (
        <div className="h-[28rem] px-6 pb-4 xl:h-auto xl:w-80 xl:shrink-0 xl:overflow-hidden xl:px-3 xl:py-4 xl:pl-0">
          <CopilotDock
            models={models}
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
            messages={copilot.messages}
            isGenerating={copilot.isGenerating}
            activity={copilot.activity}
            error={copilot.error}
            onSend={copilot.send}
            onStop={copilot.stop}
            onClear={copilot.clear}
            onClose={() => {
              setOpen(false);
              writePref(OPEN_KEY, 'false');
            }}
          />
        </div>
      )}
    </div>
  );
}

/**
 * The report: a document the user and the copilot build together. Every
 * change is a workspace action (the same vocabulary the AI uses), so the
 * user can undo, rearrange and edit anything the copilot adds.
 */
export function ReportView() {
  return (
    <WorkspaceProvider>
      <ReportBody />
    </WorkspaceProvider>
  );
}
