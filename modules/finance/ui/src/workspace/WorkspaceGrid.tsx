import { useEffect, useState, type DragEvent } from 'react';
import { PanelFrame } from './PanelFrame';
import { useWorkspace } from './WorkspaceContext';

/** Below this width every panel takes the full row. */
const STACK_BELOW_PX = 900;

function useStacked(): boolean {
  const query = `(max-width: ${STACK_BELOW_PX - 1}px)`;
  const [stacked, setStacked] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setStacked(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [query]);
  return stacked;
}

export function WorkspaceGrid() {
  const { active, dispatch } = useWorkspace();
  const stacked = useStacked();
  const [dragId, setDragId] = useState<string | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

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

  if (!active.panels.length) {
    return (
      <div className="rounded-lg border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
        This workspace is empty. Type a ticker such as AAPL, or a panel such as HEATMAP, in the command bar.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-12 gap-3" style={{ gridAutoFlow: 'row dense' }}>
      {active.panels.map((panel, i) => (
        <PanelFrame
          key={panel.id}
          panel={panel}
          index={i}
          count={active.panels.length}
          stacked={stacked}
          dragOver={overIndex === i && dragId !== panel.id}
          onDragStart={onDragStart}
          onDragOver={onDragOver}
          onDrop={onDrop}
          onDragEnd={onDragEnd}
        />
      ))}
    </div>
  );
}
