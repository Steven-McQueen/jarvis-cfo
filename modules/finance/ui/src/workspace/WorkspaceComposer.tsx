import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUp, Square } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ModelSelector } from '@/components/chat/ModelSelector';
import { COMMAND_HELP, parseCommand } from './commands';
import { listAddablePanelTypes } from './registry';
import { useWorkspace } from './WorkspaceContext';
import type { CopilotMode } from './copilot/useCopilot';

interface Feedback {
  ok: boolean;
  text: string;
}

const MODES: { key: CopilotMode; label: string; hint: string }[] = [
  { key: 'ask', label: 'Ask', hint: 'Answers only. Sees the page but changes nothing.' },
  { key: 'guide', label: 'Guide', hint: 'Can switch the ticker, open tabs and point at modules.' },
  { key: 'build', label: 'Build', hint: 'Can also add, remove, resize and move modules. You can undo it all.' },
];

/** Same font stack the Intelligence composer uses. */
const SANS = 'var(--font-sans, Inter, system-ui, sans-serif)';

interface WorkspaceComposerProps {
  modelId: string | null;
  onModelChange: (id: string) => void;
  mode: CopilotMode;
  onModeChange: (m: CopilotMode) => void;
  isGenerating: boolean;
  onAsk: (text: string) => void;
  onStop: () => void;
  placeholder?: string;
  /** Text to put in the box; a new n puts it there again. */
  prefill?: { text: string; n: number } | null;
}

/**
 * The one input on the Workspace page, built like the Intelligence composer.
 * Commands (a ticker, a module name, HELP, UNDO) run at once; anything else
 * is a question or a request for the AI. Press / anywhere to focus it.
 */
export function WorkspaceComposer({
  modelId,
  onModelChange,
  mode,
  onModeChange,
  isGenerating,
  onAsk,
  onStop,
  placeholder,
  prefill,
}: WorkspaceComposerProps) {
  const ws = useWorkspace();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState('');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [cursor, setCursor] = useState<number | null>(null);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!prefill) return;
    setValue(prefill.text);
    const el = inputRef.current;
    if (el) {
      el.focus();
      requestAnimationFrame(() => el.setSelectionRange(prefill.text.length, prefill.text.length));
    }
  }, [prefill]);

  // Feedback fades after a while so the composer stays quiet.
  useEffect(() => {
    if (!feedback) return;
    const t = window.setTimeout(() => setFeedback(null), 6000);
    return () => window.clearTimeout(t);
  }, [feedback]);

  const autoResize = () => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  };
  useEffect(autoResize, [value]);

  const suggestions = useMemo(() => {
    // Only for a single short word: longer text is a question for the AI.
    const words = value.trim().split(/\s+/);
    const word = words.length <= 2 ? (words.pop()?.toUpperCase() ?? '') : '';
    if (!word) return [];
    return listAddablePanelTypes()
      .filter((t) => t.aliases.some((a) => a.startsWith(word)))
      .slice(0, 4)
      .map((t) => ({ alias: t.aliases.find((a) => a.startsWith(word)) ?? t.aliases[0], label: t.label }));
  }, [value]);

  const run = () => {
    const input = value.trim();
    if (!input || isGenerating) return;
    setHistory((h) => [...h.filter((x) => x !== input), input].slice(-30));
    setCursor(null);
    const result = parseCommand(input, ws.active, ws.workspaces);
    setShowHelp(false);

    switch (result.kind) {
      case 'help':
        setShowHelp(true);
        setFeedback(null);
        break;
      case 'undo':
        setFeedback(ws.canUndo ? { ok: true, text: 'Undone.' } : { ok: false, text: 'Nothing to undo.' });
        ws.undo();
        break;
      case 'redo':
        setFeedback(ws.canRedo ? { ok: true, text: 'Redone.' } : { ok: false, text: 'Nothing to redo.' });
        ws.redo();
        break;
      case 'actions': {
        const r = ws.dispatch(result.actions);
        setFeedback(r.ok ? { ok: true, text: result.message } : { ok: false, text: r.error ?? 'That did not work.' });
        break;
      }
      case 'new_workspace':
        ws.createWorkspace(result.templateKey, result.name);
        setFeedback({ ok: true, text: result.message });
        break;
      case 'open_workspace':
        ws.switchWorkspace(result.id);
        setFeedback({ ok: true, text: result.message });
        break;
      case 'delete_workspace':
        ws.deleteWorkspace(result.id);
        setFeedback({ ok: true, text: result.message });
        break;
      case 'restore_defaults':
        ws.restoreDefaults();
        setFeedback({ ok: true, text: result.message });
        break;
      case 'navigate':
        navigate(result.path);
        break;
      case 'error':
        // Plain language goes to the AI; command mistakes stay here to be fixed.
        if (result.plainLanguage) {
          if (!modelId) {
            setFeedback({ ok: false, text: 'Choose a model below to ask the AI.' });
            return;
          }
          onAsk(input);
          setFeedback(null);
          break;
        }
        setFeedback({ ok: false, text: result.message });
        return; // keep the text so it can be fixed
    }
    setValue('');
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      run();
    } else if (e.key === 'Escape') {
      setValue('');
      setShowHelp(false);
      inputRef.current?.blur();
    } else if (e.key === 'ArrowUp' && history.length && !value.includes('\n')) {
      e.preventDefault();
      const next = cursor === null ? history.length - 1 : Math.max(0, cursor - 1);
      setCursor(next);
      setValue(history[next]);
    } else if (e.key === 'ArrowDown' && cursor !== null) {
      e.preventDefault();
      const next = cursor + 1;
      if (next >= history.length) {
        setCursor(null);
        setValue('');
      } else {
        setCursor(next);
        setValue(history[next]);
      }
    } else if (e.key === 'Tab' && suggestions.length) {
      e.preventDefault();
      const words = value.trimEnd().split(/\s+/);
      words[words.length - 1] = suggestions[0].alias;
      setValue(`${words.join(' ')} `);
    }
  };

  const canSend = !!value.trim() && !isGenerating;

  return (
    <div className="relative">
      {showHelp && (
        <div className="chat-model-menu absolute bottom-full left-0 right-0 z-20 mb-2 max-h-[50vh] overflow-y-auto rounded-xl p-3">
          <table className="w-full text-[0.8125rem]">
            <tbody>
              {COMMAND_HELP.map(([cmd, what]) => (
                <tr key={cmd}>
                  <td className="whitespace-nowrap py-1 pr-4 font-mono text-xs text-[var(--chat-text)]">{cmd}</td>
                  <td className="py-1 text-[var(--chat-muted)]">{what}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-[var(--chat-faint)]">
            Modules: {listAddablePanelTypes().map((t) => t.aliases[0]).join(', ')}
          </p>
        </div>
      )}
      {/* Same box as the Intelligence composer (.chat-composer in index.css) */}
      <div className="chat-composer flex flex-col gap-2.5 px-4 pb-2.5 pt-3.5">
        <div className="relative flex items-start gap-2">
          <textarea
            ref={inputRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={onKeyDown}
            rows={1}
            placeholder={placeholder ?? 'Type a ticker or a module, or ask the AI to build or explain something'}
            spellCheck={false}
            autoComplete="off"
            aria-label="Workspace command or question"
            className="min-h-[1.5rem] w-full resize-none border-none bg-transparent text-[0.9375rem] leading-relaxed outline-none placeholder:text-[var(--chat-faint)]"
            style={{ fontFamily: SANS, color: 'var(--chat-text)', caretColor: 'var(--chat-send)', maxHeight: 160 }}
          />
          {suggestions.length > 0 && (
            <div className="hidden shrink-0 items-center gap-1 pt-0.5 md:flex">
              {suggestions.map((s) => (
                <span key={s.alias} className="chat-suggest-row rounded-md px-1.5 py-0.5 text-[11px]" title={s.label}>
                  {s.alias}
                </span>
              ))}
              <span className="text-[11px] text-[var(--chat-faint)]">Tab</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <div className="chat-model-trigger flex items-center rounded-full p-0.5" role="radiogroup" aria-label="What the AI may do">
              {MODES.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  role="radio"
                  aria-checked={mode === m.key}
                  title={m.hint}
                  onClick={() => onModeChange(m.key)}
                  className={cn(
                    'rounded-full px-2.5 py-0.5 text-[0.7rem] transition-colors',
                    mode === m.key
                      ? 'bg-[var(--chat-surface)] text-[var(--chat-text)]'
                      : 'text-[var(--chat-faint)] hover:text-[var(--chat-text)]',
                  )}
                  style={{ fontFamily: SANS }}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <ModelSelector activeModelId={modelId ?? ''} onChange={onModelChange} placeholder="Choose a model" className="min-w-0" />
            {feedback && (
              <span
                className={cn('truncate text-[0.72rem]', feedback.ok ? 'text-[var(--chat-faint)]' : 'text-negative')}
                style={{ fontFamily: SANS }}
                role="status"
              >
                {feedback.text}
              </span>
            )}
          </div>
          {isGenerating ? (
            <button
              type="button"
              onClick={onStop}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--chat-border)] text-[var(--chat-text)]"
              aria-label="Stop"
              title="Stop"
            >
              <Square className="h-3 w-3" />
            </button>
          ) : (
            <button
              type="button"
              onClick={run}
              disabled={!canSend}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all duration-150"
              // Send button colours from the Intelligence composer: --chat-send, --chat-send-fg
              style={{
                background: canSend ? 'var(--chat-send)' : 'var(--chat-surface)',
                color: canSend ? 'var(--chat-send-fg)' : 'var(--chat-faint)',
                border: canSend ? '1px solid transparent' : '1px solid var(--chat-border)',
              }}
              aria-label="Send"
            >
              <ArrowUp className="h-3.5 w-3.5" strokeWidth={2.5} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
