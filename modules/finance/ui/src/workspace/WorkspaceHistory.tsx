import { Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAsk } from './AskContext';
import { cn } from '@/lib/utils';
import { useWorkspace } from './WorkspaceContext';

/*
 * Page history on the left of the Workspace, built like the Intelligence
 * Center's conversation rail (ChatHistorySidebar): New page, then every page
 * with the most recently changed first. Tokens: --chat-muted, --chat-text,
 * --chat-faint, --chat-surface-up and --chat-accent from index.css.
 */

function ago(iso: string): string {
  const d = new Date(iso);
  const mins = Math.round((Date.now() - d.getTime()) / 60000);
  if (!Number.isFinite(mins) || mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function WorkspaceHistory({ className }: { className?: string }) {
  const { workspaces, active, switchWorkspace, createWorkspace, deleteWorkspace } = useWorkspace();
  const { busy } = useAsk();
  const pages = [...workspaces].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return (
    <aside
      className={cn('flex h-full w-[14.5rem] shrink-0 flex-col', className)}
      style={{ fontFamily: 'var(--font-sans, Inter, system-ui, sans-serif)' }}
      aria-label="Workspace pages"
    >
      <div className="px-2 pb-1 pt-3">
        <button
          type="button"
          onClick={() => createWorkspace('blank', 'New page')}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[var(--chat-muted)] transition-colors hover:bg-[var(--chat-surface-up)] hover:text-[var(--chat-text)]"
        >
          <Plus className="h-4 w-4" />
          New research
        </button>
      </div>
      <div className="px-3 pb-1.5 pt-3">
        <p className="text-[0.75rem] text-[var(--chat-faint)]">Reports</p>
      </div>
      <div className="scrollbar-slim min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 pb-3">
        {pages.map((w) => {
          const on = w.id === active.id;
          const n = w.panels.length;
          return (
            <div
              key={w.id}
              role="button"
              tabIndex={0}
              aria-current={on ? 'page' : undefined}
              onClick={() => switchWorkspace(w.id)}
              onKeyDown={(e) => e.key === 'Enter' && switchWorkspace(w.id)}
              className={cn(
                'group flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left transition-colors',
                on
                  ? 'bg-[var(--chat-surface-up)] text-[var(--chat-text)]'
                  : 'text-[var(--chat-muted)] hover:bg-[var(--chat-surface-up)]',
              )}
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.8125rem]">{w.goal ?? w.name}</p>
                <p className="text-[0.7rem] text-[var(--chat-faint)]">
                  {w.goal ? 'Agent report' : `${n} ${n === 1 ? 'section' : 'sections'}`}, {ago(w.updatedAt).toLowerCase()}
                </p>
              </div>
              {workspaces.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteWorkspace(w.id);
                  }}
                  className="hidden shrink-0 rounded p-1 text-[var(--chat-faint)] transition-colors hover:text-[var(--chat-accent)] group-hover:flex"
                  title="Delete page"
                  aria-label={`Delete ${w.goal ?? w.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>
      <div className="shrink-0 px-2 pb-4">
        <p className="px-3 pb-1.5 pt-3 text-[0.75rem] text-[var(--chat-faint)]">Agents</p>
        <div className="flex items-center justify-between rounded-lg px-3 py-1.5 text-[0.8125rem] text-[var(--chat-muted)]">
          <span>Research agent</span>
          {/* Working state in the AI accent, --chat-accent */}
          <span className="text-[0.75rem]" style={{ color: busy ? 'var(--chat-accent)' : 'var(--chat-faint)' }}>
            {busy ? 'Writing' : 'Ready'}
          </span>
        </div>
        <p className="px-3 pb-1.5 pt-3 text-[0.75rem] text-[var(--chat-faint)]">Data</p>
        {[
          ['Portfolio', '/portfolio'],
          ['Watchlist', '/watchlist'],
          ['Screener', '/screener'],
          ['Markets', '/market'],
        ].map(([label, to]) => (
          <Link
            key={to}
            to={to}
            className="block rounded-lg px-3 py-1.5 text-[0.8125rem] text-[var(--chat-muted)] transition-colors hover:bg-[var(--chat-surface-up)] hover:text-[var(--chat-text)]"
          >
            {label}
          </Link>
        ))}
      </div>
    </aside>
  );
}
