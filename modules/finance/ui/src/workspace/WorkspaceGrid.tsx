import { useEffect, useState } from 'react';
import { HALF_MAX, PanelFrame } from './PanelFrame';
import { useWorkspace } from './WorkspaceContext';
import type { PanelSpec } from './spec';

/** Below this width of the page column, every module takes the full row. */
const STACK_BELOW_PX = 1100;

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

/**
 * Two half-width modules in a row share it; anything else gets the whole row.
 * A half-width module with no half-width neighbour also takes the whole row,
 * so the page never shows a hole beside a module.
 */
function rowLayout(panels: PanelSpec[]): boolean[] {
  const full: boolean[] = [];
  let i = 0;
  while (i < panels.length) {
    const half = panels[i].w <= HALF_MAX;
    const nextHalf = i + 1 < panels.length && panels[i + 1].w <= HALF_MAX;
    if (half && nextHalf) {
      full.push(false, false);
      i += 2;
    } else {
      full.push(true);
      i += 1;
    }
  }
  return full;
}

export function WorkspaceGrid() {
  const { active } = useWorkspace();
  const stacked = useStacked();

  if (!active.panels.length) {
    return (
      // Empty state in the Intelligence tones: --chat-border, --chat-muted
      <div className="rounded-xl border border-dashed border-[var(--chat-border)] px-6 py-16 text-center text-sm text-[var(--chat-muted)]">
        Nothing here yet. Add a module from the left, type a ticker such as AAPL below, or ask the AI to build this page.
      </div>
    );
  }

  const full = rowLayout(active.panels);
  return (
    <div className="grid grid-cols-2 gap-x-5 gap-y-8">
      {active.panels.map((panel, i) => (
        <PanelFrame key={panel.id} panel={panel} index={i} count={active.panels.length} fullRow={stacked || full[i]} />
      ))}
    </div>
  );
}
