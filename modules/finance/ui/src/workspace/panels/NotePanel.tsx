import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { MD_PLUGINS, mdComponents } from '@/components/chat/chatMarkdown';
import { useWorkspace } from '../WorkspaceContext';

/**
 * A Markdown note on the workspace. The copilot leaves findings here
 * (ui_add_note), and the user can write or edit notes too.
 */
export function NotePanel({ panelId, text, sources = [] }: { panelId: string; text: string; sources?: string[] }) {
  const { dispatch } = useWorkspace();
  const [editing, setEditing] = useState(!text);
  const [draft, setDraft] = useState(text);

  if (editing) {
    return (
      <div className="flex h-full flex-col gap-2 p-3">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={4000}
          placeholder="Write a note. Markdown works."
          aria-label="Note text"
          className="min-h-0 flex-1 resize-none rounded-md border border-border bg-background p-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        />
        <div className="flex justify-end gap-2">
          {text && (
            <button
              type="button"
              onClick={() => {
                setDraft(text);
                setEditing(false);
              }}
              className="rounded-md border border-border px-3 py-1 text-xs text-foreground hover:bg-accent"
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              const r = dispatch({ type: 'update_panel', panelId, props: { text: draft } });
              if (r.ok) setEditing(false);
            }}
            className="rounded-md bg-primary px-3 py-1 text-xs text-primary-foreground"
          >
            Save
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="group relative px-1 py-1">
      {/* Rendered like Intelligence answers (chat-md-* classes in index.css) */}
      <div className="text-[0.9rem] text-[var(--chat-text)]">
        <ReactMarkdown remarkPlugins={MD_PLUGINS} components={mdComponents}>{text}</ReactMarkdown>
      </div>
      {sources.length > 0 && (
        <p className="mt-2 flex flex-wrap gap-1.5 text-[0.7rem] text-[var(--chat-faint)]">
          Sources:
          {sources.map((src) => (
            <span key={src} className="rounded border border-[var(--chat-border)] px-1.5">
              {src}
            </span>
          ))}
        </p>
      )}
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="absolute right-2 top-2 rounded-md border border-border bg-card px-2 py-0.5 text-[11px] text-muted-foreground opacity-0 hover:text-foreground group-hover:opacity-100 focus:opacity-100"
      >
        Edit
      </button>
    </div>
  );
}
