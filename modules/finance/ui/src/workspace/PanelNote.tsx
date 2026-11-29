import { X } from 'lucide-react';
import { useWorkspace } from './WorkspaceContext';

/** The AI's note on the panel it points at, with the tour controls when a tour runs. */
export function PanelNote() {
  const { highlight, setHighlight, tourStep } = useWorkspace();
  if (!highlight?.note) return null;
  return (
    <div className="flex items-start gap-2 border-b border-border bg-muted px-3 py-2 text-xs text-foreground">
      <span className="mt-1 h-2 w-2 shrink-0 rounded-full" style={{ background: 'var(--chat-accent)' }} />
      <div className="flex-1">
        {highlight.steps && (
          <p className="mb-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
            Step {highlight.step} of {highlight.steps}
          </p>
        )}
        <p>{highlight.note}</p>
        {highlight.steps && (
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              disabled={highlight.step === 1}
              onClick={() => tourStep(-1)}
              className="rounded border border-border px-2 py-0.5 text-[11px] hover:bg-accent disabled:opacity-40"
            >
              Back
            </button>
            {highlight.step! < highlight.steps ? (
              <button
                type="button"
                onClick={() => tourStep(1)}
                className="rounded bg-primary px-2 py-0.5 text-[11px] text-primary-foreground"
              >
                Next
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setHighlight(null)}
                className="rounded bg-primary px-2 py-0.5 text-[11px] text-primary-foreground"
              >
                Done
              </button>
            )}
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={() => setHighlight(null)}
        className="text-muted-foreground hover:text-foreground"
        aria-label={highlight.steps ? 'End the tour' : 'Dismiss note'}
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  );
}
