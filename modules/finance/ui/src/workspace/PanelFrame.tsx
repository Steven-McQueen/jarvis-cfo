import { Component, useEffect, useRef, type DragEvent, type ErrorInfo, type ReactNode } from 'react';
import { GripVertical, MoreHorizontal, X } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { MAX_HEIGHT, MIN_HEIGHT, PANEL_WIDTHS, type PanelSpec } from './spec';
import { getPanelType } from './registry';
import { useWorkspace } from './WorkspaceContext';

/** Keeps one broken panel from taking the whole workspace down. */
class PanelErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[workspace] panel crashed', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return <p className="p-4 text-sm text-negative">This panel failed to load: {this.state.error.message}</p>;
    }
    return this.props.children;
  }
}

const WIDTH_LABELS: Record<number, string> = { 3: 'Quarter', 4: 'Third', 6: 'Half', 8: 'Two thirds', 12: 'Full' };

/** Row height in px for one unit of panel height. */
export const ROW_UNIT = 72;

interface PanelFrameProps {
  panel: PanelSpec;
  index: number;
  count: number;
  stacked: boolean;
  dragOver: boolean;
  onDragStart: (e: DragEvent, id: string) => void;
  onDragOver: (e: DragEvent, index: number) => void;
  onDrop: (e: DragEvent, index: number) => void;
  onDragEnd: () => void;
}

export function PanelFrame({ panel, index, count, stacked, dragOver, onDragStart, onDragOver, onDrop, onDragEnd }: PanelFrameProps) {
  const { active, dispatch, highlight, setHighlight, tourStep, aiReview, noteUserTouch } = useWorkspace();
  const type = getPanelType(panel.type);
  const ref = useRef<HTMLElement>(null);
  const isHighlighted = highlight?.panelId === panel.id;

  // Bring the panel the AI points at into view.
  useEffect(() => {
    if (isHighlighted) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [isHighlighted, highlight]);

  if (!type) return null;

  const pinned = typeof panel.props.symbol === 'string' ? (panel.props.symbol as string) : null;
  const symbol = type.usesSymbol ? pinned ?? active.focusSymbol : null;
  const title = panel.title ?? type.label;
  const { Component: Body } = type;
  const highlighted = isHighlighted;
  const aiChanged = !!aiReview?.panelIds.includes(panel.id);

  return (
    <section
      ref={ref}
      data-panel-id={panel.id}
      onDragOver={(e) => onDragOver(e, index)}
      onDrop={(e) => onDrop(e, index)}
      onPointerDown={() => noteUserTouch(panel.id)}
      onWheel={() => noteUserTouch(panel.id)}
      style={{
        gridColumn: stacked ? 'span 12' : `span ${panel.w}`,
        height: panel.h * ROW_UNIT,
        // The copilot's accent (--chat-accent in index.css) marks what the AI points at or changed.
        outline: highlighted || aiChanged ? `2px ${highlighted ? 'solid' : 'dashed'} var(--chat-accent)` : undefined,
        outlineOffset: highlighted || aiChanged ? 2 : undefined,
      }}
      className={cn(
        // Same surface as the Intelligence Center: --chat-surface and --chat-border in index.css
        'group flex min-w-0 flex-col overflow-hidden rounded-xl border border-[var(--chat-border)] bg-[var(--chat-surface)]',
        dragOver && 'ring-2 ring-ring',
      )}
    >
      <header className="flex h-10 shrink-0 items-center gap-2 border-b border-[var(--chat-border)] px-3">
        <span
          draggable
          onDragStart={(e) => onDragStart(e, panel.id)}
          onDragEnd={onDragEnd}
          title="Drag to move"
          className="cursor-grab text-[var(--chat-faint)] opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100 active:cursor-grabbing"
        >
          <GripVertical className="h-4 w-4" />
        </span>
        <span className="text-[0.7rem] text-[var(--chat-faint)]">{index + 1}</span>
        <h2 className="min-w-0 truncate text-[0.8125rem] font-medium text-[var(--chat-text)]">{title}</h2>
        {aiChanged && (
          <span className="rounded px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide" style={{ color: 'var(--chat-accent)' }}>
            AI
          </span>
        )}
        {symbol && !panel.title && (
          <span
            title={pinned ? `Pinned to ${symbol}` : `Follows the focus ticker (${symbol})`}
            className="shrink-0 whitespace-nowrap rounded-md border border-[var(--chat-border)] px-1.5 py-0.5 text-[0.7rem] text-[var(--chat-muted)]"
          >
            {symbol}
          </span>
        )}
        <div className="ml-auto flex items-center opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
          <DropdownMenu>
            <DropdownMenuTrigger
              className="chat-action-btn"
              aria-label="Panel options"
            >
              <MoreHorizontal className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="chat-model-menu w-48">
              <DropdownMenuLabel>Width</DropdownMenuLabel>
              {PANEL_WIDTHS.map((w) => (
                <DropdownMenuItem
                  className="chat-model-menu-item"
                  key={w}
                  disabled={w === panel.w}
                  onSelect={() => dispatch({ type: 'resize_panel', panelId: panel.id, w })}
                >
                  {WIDTH_LABELS[w]}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                  className="chat-model-menu-item"
                disabled={panel.h >= MAX_HEIGHT}
                onSelect={() => dispatch({ type: 'resize_panel', panelId: panel.id, h: panel.h + 1 })}
              >
                Taller
              </DropdownMenuItem>
              <DropdownMenuItem
                  className="chat-model-menu-item"
                disabled={panel.h <= MIN_HEIGHT}
                onSelect={() => dispatch({ type: 'resize_panel', panelId: panel.id, h: panel.h - 1 })}
              >
                Shorter
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                  className="chat-model-menu-item"
                disabled={index === 0}
                onSelect={() => dispatch({ type: 'move_panel', panelId: panel.id, toIndex: index - 1 })}
              >
                Move earlier
              </DropdownMenuItem>
              <DropdownMenuItem
                  className="chat-model-menu-item"
                disabled={index === count - 1}
                onSelect={() => dispatch({ type: 'move_panel', panelId: panel.id, toIndex: index + 1 })}
              >
                Move later
              </DropdownMenuItem>
              {type.usesSymbol && (pinned || active.focusSymbol) && (
                <>
                  <DropdownMenuSeparator />
                  {pinned ? (
                    <DropdownMenuItem
                  className="chat-model-menu-item"
                      onSelect={() =>
                        dispatch({ type: 'update_panel', panelId: panel.id, props: { symbol: undefined }, title: null })
                      }
                    >
                      Follow the focus ticker
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem
                  className="chat-model-menu-item"
                      onSelect={() =>
                        dispatch({ type: 'update_panel', panelId: panel.id, props: { symbol: active.focusSymbol } })
                      }
                    >
                      Pin to {active.focusSymbol}
                    </DropdownMenuItem>
                  )}
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          <button
            type="button"
            onClick={() => dispatch({ type: 'remove_panel', panelId: panel.id })}
            className="chat-action-btn"
            aria-label={`Close ${title}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>
      {highlighted && highlight?.note && (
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
      )}
      <div className="min-h-0 flex-1 overflow-auto">
        <PanelErrorBoundary key={`${panel.type}:${symbol ?? ''}`}>
          <Body panelId={panel.id} props={panel.props} focusSymbol={active.focusSymbol} />
        </PanelErrorBoundary>
      </div>
    </section>
  );
}
