import { Component, useEffect, useRef, type ErrorInfo, type ReactNode } from 'react';
import { MoreHorizontal, X } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { MAX_HEIGHT, MIN_HEIGHT, type PanelSpec } from './spec';
import { getPanelType } from './registry';
import { useWorkspace } from './WorkspaceContext';
import { useAsk } from './AskContext';

/** Keeps one broken module from taking the whole workspace down. */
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
      return <p className="p-4 text-sm text-negative">This module failed to load: {this.state.error.message}</p>;
    }
    return this.props.children;
  }
}

/** Height in px for one unit of panel height (charts only; other modules grow with their content). */
export const ROW_UNIT = 72;

/** Widths up to this many of 12 columns share a row with a neighbour; wider ones take the full row. */
export const HALF_MAX = 6;

/** Matches the Intelligence Center's quiet labels (--chat-faint in index.css). */
const LABEL = 'text-[0.75rem]';

function HighlightNote() {
  const { highlight, tourStep, setHighlight } = useWorkspace();
  if (!highlight?.note) return null;
  return (
    // Same surface as the Intelligence composer: --chat-surface-up and --chat-border; AI accent --chat-accent
    <div
      className="mb-2 flex items-start gap-2 rounded-xl border border-[var(--chat-border)] bg-[var(--chat-surface-up)] px-3 py-2.5 text-[0.8125rem] text-[var(--chat-text)]"
      role="status"
    >
      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: 'var(--chat-accent)' }} />
      <div className="min-w-0 flex-1">
        {highlight.steps && (
          <p className={cn(LABEL, 'mb-0.5 text-[var(--chat-faint)]')}>
            Step {highlight.step} of {highlight.steps}
          </p>
        )}
        <p className="leading-relaxed">{highlight.note}</p>
        {highlight.steps && (
          <div className="mt-2 flex gap-1.5">
            <button
              type="button"
              disabled={highlight.step === 1}
              onClick={() => tourStep(-1)}
              className="chat-suggest-row rounded-md px-2.5 py-0.5 text-xs disabled:opacity-40"
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => (highlight.step! < highlight.steps! ? tourStep(1) : setHighlight(null))}
              className="chat-suggest-row rounded-md px-2.5 py-0.5 text-xs"
            >
              {highlight.step! < highlight.steps ? 'Next' : 'Done'}
            </button>
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={() => setHighlight(null)}
        className="chat-action-btn"
        aria-label={highlight.steps ? 'End the tour' : 'Dismiss note'}
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

interface PanelFrameProps {
  panel: PanelSpec;
  index: number;
  count: number;
  /** True when this module takes the whole row (wide, unpaired, or a narrow page). */
  fullRow: boolean;
}

/**
 * One module on the workspace page: a quiet numbered label like a report
 * section, the module itself, and its controls showing on hover.
 */
export function PanelFrame({ panel, index, count, fullRow }: PanelFrameProps) {
  const { active, dispatch, highlight, aiReview, noteUserTouch, arriving } = useWorkspace();
  const isArriving = arriving === panel.id;
  const { ask, prefill, busy } = useAsk();
  const type = getPanelType(panel.type);
  const ref = useRef<HTMLElement>(null);
  const isHighlighted = highlight?.panelId === panel.id;

  // Bring the module the AI points at into view.
  useEffect(() => {
    if (isHighlighted) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [isHighlighted, highlight]);

  // Follow the AI as it builds: bring each new module into view as it arrives.
  useEffect(() => {
    if (isArriving) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [isArriving]);

  if (!type) return null;

  const pinned = typeof panel.props.symbol === 'string' ? (panel.props.symbol as string) : null;
  const symbol = type.usesSymbol ? pinned ?? active.focusSymbol : null;
  const title = panel.title ?? type.label;
  const { Component: Body } = type;
  const aiChanged = !!aiReview?.panelIds.includes(panel.id);
  const half = panel.w <= HALF_MAX;
  const marked = isHighlighted || aiChanged;

  return (
    <section
      ref={ref}
      id={`module-${panel.id}`}
      data-panel-id={panel.id}
      onPointerDown={() => noteUserTouch(panel.id)}
      onWheel={() => noteUserTouch(panel.id)}
      style={{ gridColumn: fullRow ? '1 / -1' : undefined }}
      className={cn('group min-w-0 scroll-mt-4', isArriving && 'animate-in fade-in slide-in-from-bottom-2 duration-500')}
    >
      <header className="relative mb-2 flex h-7 items-center gap-2 px-1">
        <h2
          className="vt-display min-w-0 truncate text-[1.2rem] text-[var(--color-ink)]"
        >
          {title}
        </h2>
        {symbol && !panel.title && (
          <span
            title={pinned ? `Pinned to ${symbol}` : `Follows the focus ticker (${symbol})`}
            className="shrink-0 text-[0.7rem] text-[var(--chat-faint)]"
          >
            {symbol}
            {pinned ? '' : ' (focus)'}
          </span>
        )}
        {aiChanged && (
          <span className={cn(LABEL, 'shrink-0')} style={{ color: 'var(--chat-accent)' }}>
            Added by the AI
          </span>
        )}
        {/* Controls float over the label on hover, so titles keep their full width; page background --background */}
        <div className="pointer-events-none absolute right-0 top-0 flex h-7 items-center gap-1 bg-background pl-2 opacity-0 transition-opacity focus-within:pointer-events-auto focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100">
          {/* Talk to the AI about this module. Pills use .chat-suggest-row from index.css. */}
          {[
            {
              label: 'Explain',
              run: () => {
                const q = `Explain module ${index + 1} ("${title}"): what it shows, what stands out${active.goal ? ` and what it means for the question "${active.goal}"` : ''}.`;
                if (!ask(q, { mode: 'guide', label: `Explain ${title}` })) prefill(q);
              },
            },
            {
              label: 'Dig deeper',
              run: () => {
                const q = `Dig deeper into module ${index + 1} ("${title}"): add the most useful follow-up modules right after it.`;
                if (!ask(q, { mode: 'build', label: `Dig deeper into ${title}` })) prefill(q);
              },
            },
            { label: 'Change', run: () => prefill(`Change module ${index + 1} ("${title}"): `) },
          ].map((b) => (
            <button
              key={b.label}
              type="button"
              disabled={busy && b.label !== 'Change'}
              onClick={b.run}
              className="chat-suggest-row rounded-full px-2.5 py-0.5 text-[0.72rem] disabled:opacity-40"
            >
              {b.label}
            </button>
          ))}
          <DropdownMenu>
            <DropdownMenuTrigger className="chat-action-btn" aria-label={`Options for ${title}`}>
              <MoreHorizontal className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="chat-model-menu w-52 p-1">
              <DropdownMenuItem
                className="chat-model-menu-item"
                onSelect={() => dispatch({ type: 'resize_panel', panelId: panel.id, w: half ? 12 : 6 })}
              >
                {half ? 'Full width' : 'Half width'}
              </DropdownMenuItem>
              {type.fixedHeight && (
                <>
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
                </>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="chat-model-menu-item"
                disabled={index === 0}
                onSelect={() => dispatch({ type: 'move_panel', panelId: panel.id, toIndex: index - 1 })}
              >
                Move up
              </DropdownMenuItem>
              <DropdownMenuItem
                className="chat-model-menu-item"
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
                      onSelect={() => dispatch({ type: 'update_panel', panelId: panel.id, props: { symbol: active.focusSymbol } })}
                    >
                      Keep on {active.focusSymbol}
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
            aria-label={`Remove ${title}`}
            title="Remove"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>
      {isHighlighted && <HighlightNote />}
      <div
        style={{
          height: type.fixedHeight ? panel.h * ROW_UNIT : undefined,
          // The copilot's accent (--chat-accent in index.css) marks what the AI points at or changed.
          outline: marked || isArriving ? `1.5px ${isHighlighted || isArriving ? 'solid' : 'solid'} var(--chat-accent)` : undefined,
          outlineOffset: marked || isArriving ? 3 : undefined,
        }}
        className={cn(
          'min-w-0',
          type.fixedHeight && 'overflow-hidden',
          // Modules without a card of their own get the Intelligence surface: --chat-surface and --chat-border
          !type.ownCard && 'vt-ticks bg-[var(--color-paper-2)]',
        )}
      >
        <PanelErrorBoundary key={`${panel.type}:${symbol ?? ''}`}>
          <Body panelId={panel.id} props={panel.props} focusSymbol={active.focusSymbol} />
        </PanelErrorBoundary>
        {!type.ownCard && (
          <>
            <span className="vt-t1" aria-hidden />
            <span className="vt-t2" aria-hidden />
          </>
        )}
      </div>
    </section>
  );
}
