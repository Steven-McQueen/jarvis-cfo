import { useMemo, useState, type DragEvent } from 'react';
import { ReportSection } from './ReportSection';
import { useWorkspace } from './WorkspaceContext';
import { getPanelType } from './registry';

/** Sections this wide or narrower may share a row with a neighbour. */
const HALF_MAX_W = 6;

/** The workspace laid out as a report: a title, contents, then the sections one after another. */
export function ReportDocument() {
  const { active, dispatch } = useWorkspace();
  const [dragId, setDragId] = useState<string | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [draftName, setDraftName] = useState<string | null>(null);

  // Two narrow sections in a row sit side by side; a lone narrow one takes the full width.
  const halves = useMemo(() => {
    const flags = active.panels.map(() => false);
    for (let i = 0; i < active.panels.length - 1; i++) {
      if (active.panels[i].w <= HALF_MAX_W && active.panels[i + 1].w <= HALF_MAX_W) {
        flags[i] = true;
        flags[i + 1] = true;
        i++;
      }
    }
    return flags;
  }, [active.panels]);

  const onDragStart = (e: DragEvent, id: string) => {
    setDragId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
  };
  const onDragOver = (e: DragEvent, index: number) => {
    if (!dragId) return;
    e.preventDefault();
    if (overIndex !== index) setOverIndex(index);
  };
  const onDrop = (e: DragEvent, index: number) => {
    e.preventDefault();
    if (dragId) dispatch({ type: 'move_panel', panelId: dragId, toIndex: index });
    setDragId(null);
    setOverIndex(null);
  };
  const onDragEnd = () => {
    setDragId(null);
    setOverIndex(null);
  };

  const commitName = () => {
    const name = (draftName ?? '').trim();
    setDraftName(null);
    if (name && name !== active.name) dispatch({ type: 'rename_workspace', name: name.slice(0, 60) });
  };

  const contents = active.panels
    .map((p, i) => ({ id: p.id, n: i + 1, label: p.title ?? getPanelType(p.type)?.label ?? '' }))
    .filter((c) => c.label);

  return (
    <article className="mx-auto w-full max-w-4xl">
      <header className="mb-8">
        <input
          value={draftName ?? active.name}
          onChange={(e) => setDraftName(e.target.value)}
          onBlur={commitName}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur();
            if (e.key === 'Escape') {
              setDraftName(null);
              e.currentTarget.blur();
            }
          }}
          aria-label="Report title"
          maxLength={60}
          className="w-full rounded bg-transparent text-3xl font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          style={{ fontFamily: 'var(--font-serif)' }}
        />
        <p className="mt-1 text-sm text-muted-foreground">
          {active.panels.length} {active.panels.length === 1 ? 'section' : 'sections'}
          {active.focusSymbol && (
            <>
              {' · '}Focus <span className="font-mono text-foreground">{active.focusSymbol}</span>
            </>
          )}
          {' · '}Updated {new Date(active.updatedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
        </p>
        {contents.length > 2 && (
          <nav aria-label="Contents" className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {contents.map((c) => (
              <a
                key={c.id}
                href={`#section-${c.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById(`section-${c.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="text-muted-foreground hover:text-foreground"
              >
                <span className="mr-1 font-mono text-xs">{c.n}</span>
                {c.label}
              </a>
            ))}
          </nav>
        )}
      </header>

      {!active.panels.length ? (
        <div className="rounded-lg border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          This report is empty. Type a ticker such as AAPL, or a module such as HEATMAP, in the command bar, or ask the
          copilot to build it.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-x-8 gap-y-10 md:grid-cols-2">
          {active.panels.map((panel, i) => (
            <ReportSection
              key={panel.id}
              panel={panel}
              index={i}
              count={active.panels.length}
              half={halves[i]}
              dragOver={overIndex === i && dragId !== panel.id}
              onDragStart={onDragStart}
              onDragOver={onDragOver}
              onDrop={onDrop}
              onDragEnd={onDragEnd}
            />
          ))}
        </div>
      )}
    </article>
  );
}
