import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { COMMAND_HELP, parseCommand } from './commands';
import { listPanelTypes } from './registry';
import { useWorkspace } from './WorkspaceContext';

interface Feedback {
  ok: boolean;
  text: string;
}

/**
 * Terminal-style command line. Press / anywhere on the workspace to focus it.
 * Up and down arrows walk through earlier commands.
 */
export function CommandBar({ onAsk }: { onAsk?: (text: string) => void }) {
  const ws = useWorkspace();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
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

  const suggestions = useMemo(() => {
    const word = value.trim().split(/\s+/).pop()?.toUpperCase() ?? '';
    if (!word) return [];
    return listPanelTypes()
      .filter((t) => t.aliases.some((a) => a.startsWith(word)))
      .slice(0, 5)
      .map((t) => ({ alias: t.aliases.find((a) => a.startsWith(word)) ?? t.aliases[0], label: t.label }));
  }, [value]);

  const run = () => {
    const input = value.trim();
    if (!input) return;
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
        // Plain language goes to the copilot; command mistakes stay here to be fixed.
        if (result.plainLanguage && onAsk) {
          onAsk(input);
          setFeedback({ ok: true, text: 'Sent to the copilot.' });
          break;
        }
        setFeedback({ ok: false, text: result.message });
        return; // keep the text so it can be fixed
    }
    setValue('');
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      run();
    } else if (e.key === 'Escape') {
      setValue('');
      setShowHelp(false);
      inputRef.current?.blur();
    } else if (e.key === 'ArrowUp' && history.length) {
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

  return (
    <div className="relative">
      {/* Command line: --card, --border, --ring and --primary tokens from index.css */}
      <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 focus-within:ring-2 focus-within:ring-ring">
        <ChevronRight className="h-4 w-4 shrink-0 text-primary" />
        <input
          ref={inputRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={onAsk ? "A ticker (AAPL), a panel (HEATMAP), HELP, or ask the copilot anything. Press / to focus." : "Type a ticker (AAPL), a panel (HEATMAP) or HELP. Press / to focus."}
          spellCheck={false}
          autoComplete="off"
          aria-label="Command bar"
          className="h-10 w-full bg-transparent font-mono text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
        />
        {suggestions.length > 0 && (
          <div className="hidden shrink-0 items-center gap-1 md:flex">
            {suggestions.map((s) => (
              <span key={s.alias} className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[11px] text-secondary-foreground">
                {s.alias}
              </span>
            ))}
            <span className="text-[11px] text-muted-foreground">Tab</span>
          </div>
        )}
      </div>
      {feedback && !showHelp && (
        <p className={cn('mt-1 px-1 text-xs', feedback.ok ? 'text-muted-foreground' : 'text-negative')}>{feedback.text}</p>
      )}
      {showHelp && (
        <div className="absolute left-0 right-0 top-12 z-20 rounded-lg border border-border bg-popover p-3 text-popover-foreground shadow-lg">
          <table className="w-full text-sm">
            <tbody>
              {COMMAND_HELP.map(([cmd, what]) => (
                <tr key={cmd}>
                  <td className="whitespace-nowrap py-1 pr-4 font-mono text-xs text-primary">{cmd}</td>
                  <td className="py-1 text-muted-foreground">{what}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-muted-foreground">
            Panels: {listPanelTypes().map((t) => t.aliases[0]).join(', ')}
          </p>
        </div>
      )}
    </div>
  );
}
