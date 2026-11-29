import { useEffect, useRef, type DragEvent } from 'react';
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
import { PanelErrorBoundary } from './PanelErrorBoundary';
import { PanelNote } from './PanelNote';

const WIDTH_LABELS: Record<number, string> = { 3: 'Quarter', 4: 'Third', 6: 'Half', 8: 'Two thirds', 12: 'Full' };

/** Row height in px for one unit of module height. */
const ROW_UNIT = 72;

interface ReportSectionProps {
  panel: PanelSpec;
  index: number;
  count: number;
  /** True when the section shares its row with the next or previous one. */
  half: boolean;
  dragOver: boolean;
  onDragStart: (e: DragEvent, id: string) => void;
  onDragOver: (e: DragEvent, index: number) => void;
  onDrop: (e: DragEvent, index: number) => void;
  onDragEnd: () => void;
}

/**
 * One section of the report: a numbered heading and the module under it.
 * The module sits straight on the page, with no card around it, so the whole
 * thing reads like a document. The edit controls appear on hover.
 */
export function ReportSection({ panel, index, count, half, dragOver, onDragStart, onDragOver, onDrop, onDragEnd }: ReportSectionProps) {
  const { active, dispatch, highlight, aiReview, noteUserTouch } = useWorkspace();
  const type = getPanelType(panel.type);
  const ref = useRef<HTMLElement>(null);
  const isHighlighted = highlight?.panelId === panel.id;

  // Bring the section the AI points at into view.
  useEffect(() => {
    if (isHighlighted) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [isHighlighted, highlight]);

  if (!type) return null;

  const pinned = typeof panel.props.symbol === 'string' ? (panel.props.symbol as string) : null;
  const symbol = type.usesSymbol ? pinned ?? active.focusSymbol : null;
  const isNote = panel.type === 'note';
  const title = panel.title ?? (isNote ? '' : type.label);
  const { Component: Body } = type;
  const aiChanged = !!aiReview?.panelIds.includes(panel.id);

  return (
    <section
      ref={ref}
      id={`section-${panel.id}`}
      data-panel-id={panel.id}
      onDragOver={(e) => onDragOver(e, index)}
      onDrop={(e) => onDrop(e, index)}
      onPointerDown={() => noteUserTouch(panel.id)}
      onWheel={() => noteUserTouch(panel.id)}
      style={{
        // The copilot's accent (--chat-accent in index.css) marks what the AI points at or changed.
        outline: isHighlighted || aiChanged ? `2px ${isHighlighted ? 'solid' : 'dashed'} var(--chat-accent)` : undefined,
        outlineOffset: isHighlighted || aiChanged ? 8 : undefined,
      }}
      className={cn(
        'group relative min-w-0 scroll-mt-4 rounded-sm',
        half ? 'md:col-span-1' : 'md:col-span-2',
        dragOver && 'ring-2 ring-ring ring-offset-8 ring-offset-background',
      )}
    >
      {(title || !isNote) && (
        // Rule under the heading: --border token from index.css
        <header className="mb-3 flex items-baseline gap-3 border-b border-border pb-1.5">
          <span className="font-mono text-xs text-muted-foreground">{index + 1}</span>
          <h2 className="min-w-0 truncate text-lg font-semibold text-foreground" style={{ fontFamily: 'var(--font-serif)' }}>
            {title}
          </h2>
          {aiChanged && (
            <span className="text-[10px] font-medium uppercase tracking-wide" style={{ color: 'var(--chat-accent)' }}>
              AI
            </span>
          )}
          {symbol && !panel.title && (
            <span
              title={pinned ? `Pinned to ${symbol}` : `Follows the focus ticker (${symbol})`}
              className="shrink-0 whitespace-nowrap rounded bg-secondary px-1.5 py-0.5 font-mono text-[11px] text-secondary-foreground"
            >
              {symbol}
            </span>
          )}
          <div className="ml-auto flex items-center gap-0.5 self-center opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
            <span
              draggable
              onDragStart={(e) => onDragStart(e, panel.id)}
              onDragEnd={onDragEnd}
              title="Drag to move"
              className="cursor-grab rounded p-1 text-muted-foreground active:cursor-grabbing"
            >
              <GripVertical className="h-4 w-4" />
            </span>
            <DropdownMenu>
              <DropdownMenuTrigger
                className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                aria-label="Section options"
              >
                <MoreHorizontal className="h-4 w-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel>Width</DropdownMenuLabel>
                {PANEL_WIDTHS.map((w) => (
                  <DropdownMenuItem
                    key={w}
                    disabled={w === panel.w}
                    onSelect={() => dispatch({ type: 'resize_panel', panelId: panel.id, w })}
                  >
                    {WIDTH_LABELS[w]}
                  </DropdownMenuItem>
                ))}
                {!isNote && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      disabled={panel.h >= MAX_HEIGHT}
                      onSelect={() => dispatch({ type: 'resize_panel', panelId: panel.id, h: panel.h + 1 })}
                    >
                      Taller
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      disabled={panel.h <= MIN_HEIGHT}
                      onSelect={() => dispatch({ type: 'resize_panel', panelId: panel.id, h: panel.h - 1 })}
                    >
                      Shorter
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  disabled={index === 0}
                  onSelect={() => dispatch({ type: 'move_panel', panelId: panel.id, toIndex: index - 1 })}
                >
                  Move up
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={index === count - 1}
                  onSelect={() => dispatch({ type: 'move_panel', panelId: panel.id, toIndex: index + 1 })}
                >
                  Move down
                </DropdownMenuItem>
                {type.usesSymbol && (pinned || active.focusSymbol) && (
                  <>
                    <DropdownMenuSeparator />
                    {pinned ? (
                      <DropdownMenuItem
                        onSelect={() =>
                          dispatch({ type: 'update_panel', panelId: panel.id, props: { symbol: undefined }, title: null })
                        }
                      >
                        Follow the focus ticker
                      </DropdownMenuItem>
                    ) : (
                      <DropdownMenuItem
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
              className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              aria-label={`Remove ${title || 'section'}`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>
      )}
      {isHighlighted && (
        <div className="mb-3 overflow-hidden rounded-md border border-border">
          <PanelNote />
        </div>
      )}
      {/* A note is prose and takes the height it needs; every other module has a set height with its own scroll. */}
      <div
        className={cn('min-h-0', !isNote && 'overflow-auto rounded-md border border-border bg-card')}
        style={isNote ? undefined : { height: panel.h * ROW_UNIT }}
      >
        <PanelErrorBoundary key={`${panel.type}:${symbol ?? ''}`}>
          <Body panelId={panel.id} props={panel.props} focusSymbol={active.focusSymbol} />
        </PanelErrorBoundary>
      </div>
    </section>
  );
}
