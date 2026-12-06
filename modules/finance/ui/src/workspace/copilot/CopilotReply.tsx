import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Check, ChevronDown, ChevronUp, Trash2, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { MD_PLUGINS, mdComponents } from '@/components/chat/chatMarkdown';
import type { CopilotMessage } from './useCopilot';

interface CopilotReplyProps {
  messages: CopilotMessage[];
  isGenerating: boolean;
  activity: string | null;
  error: string | null;
  onClear: () => void;
  onClose: () => void;
}

function Turn({ m }: { m: CopilotMessage }) {
  if (m.role === 'user') {
    return (
      <p className="text-[0.8125rem] text-[var(--chat-muted)]">
        <span className="text-[var(--chat-faint)]">You: </span>
        {m.content}
      </p>
    );
  }
  return (
    <div className="space-y-1.5">
      {m.actions && m.actions.length > 0 && (
        <ul className="space-y-0.5">
          {m.actions.map((a, i) => (
            <li
              key={i}
              className={cn('flex items-center gap-1.5 text-[0.72rem]', a.ok ? 'text-[var(--chat-faint)]' : 'text-negative')}
            >
              {a.ok ? <Check className="h-3 w-3" style={{ color: 'var(--chat-accent)' }} /> : <X className="h-3 w-3" />}
              {a.label}
            </li>
          ))}
        </ul>
      )}
      {m.content && (
        <div className="text-[0.9rem] text-[var(--chat-text)]">
          <ReactMarkdown remarkPlugins={MD_PLUGINS} components={mdComponents}>
            {m.content}
          </ReactMarkdown>
        </div>
      )}
    </div>
  );
}

/**
 * The AI's answer, shown just above the composer: the latest exchange, or
 * the whole conversation when expanded. Rendered like Intelligence replies.
 */
export function CopilotReply({ messages, isGenerating, activity, error, onClear, onClose }: CopilotReplyProps) {
  const [expanded, setExpanded] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Keep the newest text in view without moving the page behind it.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, activity, expanded]);

  if (!messages.length && !error) return null;

  const lastUser = messages.map((m) => m.role).lastIndexOf('user');
  const shown = expanded || lastUser < 0 ? messages : messages.slice(lastUser);
  const earlier = messages.length - shown.length;

  return (
    // Surface and border from the Intelligence chat: --chat-surface, --chat-border
    <div className="mb-2 overflow-hidden rounded-2xl border border-[var(--chat-border)] bg-[var(--chat-surface)]" aria-live="polite">
      <div className="flex items-center gap-2 px-4 pt-2.5">
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: 'var(--chat-accent)' }} />
        <span className="text-[0.65rem] uppercase tracking-[0.1em] text-[var(--chat-faint)]">AI</span>
        <div className="ml-auto flex items-center">
          {(earlier > 0 || expanded) && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="chat-action-btn"
              aria-label={expanded ? 'Show only the latest answer' : 'Show the whole conversation'}
              title={expanded ? 'Latest only' : `Show ${earlier} earlier`}
            >
              {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
            </button>
          )}
          <button type="button" onClick={onClear} className="chat-action-btn" aria-label="Clear the conversation" title="Clear">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={onClose} className="chat-action-btn" aria-label="Hide the answer" title="Hide">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div ref={scrollRef} className="max-h-[32vh] space-y-3 overflow-y-auto px-4 pb-3 pt-1 scrollbar-slim">
        {shown.map((m) => (
          <Turn key={m.id} m={m} />
        ))}
        {activity && <p className="animate-pulse text-[0.75rem] text-[var(--chat-faint)]">{activity}...</p>}
        {isGenerating && !activity && <p className="animate-pulse text-[0.75rem] text-[var(--chat-faint)]">Thinking...</p>}
        {error && <p className="text-[0.75rem] text-negative">{error}</p>}
      </div>
    </div>
  );
}
