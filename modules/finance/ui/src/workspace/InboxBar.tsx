import { useCallback, useEffect, useState } from 'react';
import { Inbox, X } from 'lucide-react';
import { API_BASE_URL } from '@/config/api';
import { useWorkspace } from './WorkspaceContext';

interface InboxItem {
  id: string;
  title: string;
  text: string;
  source: string;
  createdAt: string;
}

const POLL_MS = 30_000;

/**
 * Notes that scheduled jobs left for the Workspace. Nothing is pinned until
 * the user says so; pinning is an AI change, so Keep and Undo all still apply.
 */
export function InboxBar() {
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

  const pin = (item: InboxItem) => {
    const r = dispatch({ type: 'add_panel', panelType: 'note', props: { text: item.text }, title: item.title }, 'ai');
    if (r.ok) remove(item.id);
  };

  if (!items.length) return null;

  return (
    <div className="space-y-2 rounded-lg border border-border bg-card p-3" role="region" aria-label="Results from scheduled jobs">
      <div className="flex items-center gap-2 text-sm font-medium text-foreground">
        {/* Accent: --chat-accent from index.css marks what the AI produced */}
        <Inbox className="h-4 w-4" style={{ color: 'var(--chat-accent)' }} />
        {items.length} {items.length === 1 ? 'result' : 'results'} from scheduled jobs
      </div>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item.id} className="flex items-start gap-2 rounded-md bg-muted px-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">{item.title}</p>
              <p className="line-clamp-2 whitespace-pre-line text-xs text-muted-foreground">{item.text}</p>
            </div>
            <button
              type="button"
              onClick={() => pin(item)}
              className="shrink-0 rounded-md bg-primary px-3 py-1 text-xs text-primary-foreground"
            >
              Pin as note
            </button>
            <button
              type="button"
              onClick={() => remove(item.id)}
              className="shrink-0 rounded p-1 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              aria-label={`Dismiss ${item.title}`}
            >
              <X className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
