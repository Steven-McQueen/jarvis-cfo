import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Check, Square, Trash2, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ChatModelDefinition } from '@/config/chatModels';
import type { CopilotMessage, CopilotMode } from './useCopilot';

const MODES: { key: CopilotMode; label: string; hint: string }[] = [
  { key: 'ask', label: 'Ask', hint: 'Answers only. Sees your screen but changes nothing.' },
  { key: 'guide', label: 'Guide', hint: 'Can switch the ticker, open workspaces and point at panels.' },
  { key: 'build', label: 'Build', hint: 'Can also add, close, resize and move panels. You can undo it all.' },
];

interface CopilotDockProps {
  models: ChatModelDefinition[];
  modelId: string | null;
  onModelChange: (id: string | null) => void;
  mode: CopilotMode;
  onModeChange: (m: CopilotMode) => void;
  messages: CopilotMessage[];
  isGenerating: boolean;
  activity: string | null;
  error: string | null;
  onSend: (text: string) => void;
  onStop: () => void;
  onClear: () => void;
  onClose: () => void;
}

/** The copilot's side panel on the Workspace page. */
export function CopilotDock(props: CopilotDockProps) {
  const { models, modelId, onModelChange, mode, onModeChange, messages, isGenerating, activity, error } = props;
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages, activity]);

  const submit = () => {
    if (!draft.trim() || isGenerating) return;
    props.onSend(draft);
    setDraft('');
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  const modeHint = MODES.find((m) => m.key === mode)?.hint;

  return (
    // Surfaces: --card, --border and --muted tokens from index.css; AI accent: --chat-accent
    <aside className="flex h-full min-h-[420px] flex-col overflow-hidden rounded-lg border border-border bg-card" aria-label="Copilot">
      <header className="flex items-center gap-2 border-b border-border px-3 py-2">
        <span className="h-2 w-2 rounded-full" style={{ background: 'var(--chat-accent)' }} />
        <h2 className="text-sm font-medium text-foreground">Copilot</h2>
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={props.onClear}
            title="Clear the conversation"
            aria-label="Clear the conversation"
            className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
          >
            <Trash2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={props.onClose}
            title="Hide the copilot"
            aria-label="Hide the copilot"
            className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      <div className="space-y-2 border-b border-border px-3 py-2">
        <div className="flex rounded-md bg-muted p-0.5" role="radiogroup" aria-label="What the copilot may do">
          {MODES.map((m) => (
            <button
              key={m.key}
              type="button"
              role="radio"
              aria-checked={mode === m.key}
              title={m.hint}
              onClick={() => onModeChange(m.key)}
              className={cn(
                'flex-1 rounded px-2 py-1 text-xs transition-colors',
                mode === m.key ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
        <p className="text-[11px] leading-snug text-muted-foreground">{modeHint}</p>
        <select
          value={modelId ?? ''}
          onChange={(e) => onModelChange(e.target.value || null)}
          aria-label="Model"
          className="w-full rounded-md border border-border bg-background px-2 py-1 text-xs text-foreground"
        >
          <option value="">Choose a model...</option>
          {models.map((m) => (
            <option key={m.model_id} value={m.model_id}>
              {m.label}
            </option>
          ))}
        </select>
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3">
        {messages.length === 0 && (
          <div className="space-y-2 text-xs text-muted-foreground">
            <p>Ask about anything on your screen. Try:</p>
            <ul className="list-disc space-y-1 pl-4">
              <li>Why is the focused stock moving today?</li>
              <li>Show me NVDA and point out the valuation.</li>
              <li>Build me an earnings-week view for AAPL and MSFT.</li>
            </ul>
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={cn('text-sm', m.role === 'user' ? 'flex justify-end' : '')}>
            {m.role === 'user' ? (
              <p className="max-w-[85%] rounded-lg bg-muted px-3 py-2 text-foreground">{m.content}</p>
            ) : (
              <div className="space-y-2">
                {m.actions && m.actions.length > 0 && (
                  <ul className="space-y-1">
                    {m.actions.map((a, i) => (
                      <li
                        key={i}
                        className={cn('flex items-center gap-1.5 text-[11px]', a.ok ? 'text-muted-foreground' : 'text-negative')}
                      >
                        {a.ok ? <Check className="h-3 w-3" style={{ color: 'var(--chat-accent)' }} /> : <X className="h-3 w-3" />}
                        {a.label}
                      </li>
                    ))}
                  </ul>
                )}
                {m.content && (
                  <div className="prose prose-sm max-w-none text-foreground dark:prose-invert">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
        {activity && <p className="animate-pulse text-xs text-muted-foreground">{activity}...</p>}
        {isGenerating && !activity && <p className="animate-pulse text-xs text-muted-foreground">Thinking...</p>}
        {error && <p className="text-xs text-negative">{error}</p>}
        <div ref={endRef} />
      </div>

      <div className="border-t border-border p-2">
        <div className="flex items-end gap-2">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            rows={2}
            placeholder={modelId ? 'Ask the copilot...' : 'Choose a model above to start'}
            aria-label="Message the copilot"
            className="min-h-[40px] flex-1 resize-none rounded-md border border-border bg-background px-2 py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
          {isGenerating ? (
            <button
              type="button"
              onClick={props.onStop}
              className="flex h-9 items-center gap-1 rounded-md border border-border px-3 text-xs text-foreground hover:bg-accent"
            >
              <Square className="h-3 w-3" /> Stop
            </button>
          ) : (
            <button
              type="button"
              onClick={submit}
              disabled={!draft.trim() || !modelId}
              className="h-9 rounded-md bg-primary px-3 text-xs text-primary-foreground disabled:opacity-40"
            >
              Send
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
