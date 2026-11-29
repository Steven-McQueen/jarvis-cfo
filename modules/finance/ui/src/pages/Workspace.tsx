import { Plus, Redo2, Undo2 } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { CommandBar } from '@/workspace/CommandBar';
import { WorkspaceGrid } from '@/workspace/WorkspaceGrid';
import { WorkspaceProvider, useWorkspace } from '@/workspace/WorkspaceContext';
import { listPanelTypes } from '@/workspace/registry';
import { TEMPLATES } from '@/workspace/templates';

function WorkspaceTabs() {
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
            aria-label="New workspace"
          >
            <Plus className="h-4 w-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-64">
            <DropdownMenuLabel>New workspace</DropdownMenuLabel>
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
            Add panel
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

function WorkspaceBody() {
  const { active } = useWorkspace();
  return (
    <div className="space-y-3 py-4">
      <WorkspaceTabs />
      <CommandBar />
      {active.focusSymbol && (
        <p className="text-xs text-muted-foreground">
          Focus: <span className="font-mono text-foreground">{active.focusSymbol}</span>. Quote, chart and news panels
          without their own ticker follow it.
        </p>
      )}
      <WorkspaceGrid />
    </div>
  );
}

/**
 * Workspace: a terminal made of panels. The user arranges it by hand or with
 * the command bar; every change is a workspace action, the same vocabulary
 * the AI agent will use to show and build things in a later stage.
 */
export default function Workspace() {
  return (
    <WorkspaceProvider>
      <WorkspaceBody />
    </WorkspaceProvider>
  );
}
