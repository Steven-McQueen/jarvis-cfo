/**
 * Copilot chat for the Workspace page.
 *
 * Streams from the finance backend's /api/chat like the Intelligence chat,
 * and adds two things: the screen context with every message, and the
 * ui_ tool calls, applied to the workspace as they are accepted.
 */
import { useCallback, useRef, useState } from 'react';
import { API_BASE_URL } from '@/config/api';
import { useWorkspace } from '../WorkspaceContext';
import { buildScreenContext } from './screenContext';
import { applyUiToolCall, type BridgeTurn } from './uiBridge';

export type CopilotMode = 'ask' | 'guide' | 'build';

export interface CopilotMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  /** What the AI did on screen during this answer. */
  actions?: { ok: boolean; label: string }[];
}

const DATA_TOOL_LABELS: Record<string, string> = {
  search_symbol: 'Searching symbols',
  get_company_snapshot: 'Fetching quote and profile',
  get_fundamentals: 'Fetching fundamentals',
  get_analyst_view: 'Fetching analyst view',
  get_recent_news: 'Fetching news',
  get_peers: 'Finding peers',
  get_financial_statement: 'Fetching statements',
};

export function useCopilot(modelId: string | null, mode: CopilotMode) {
  const ws = useWorkspace();
  const wsRef = useRef(ws);
  wsRef.current = ws;
  const [messages, setMessages] = useState<CopilotMessage[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [activity, setActivity] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const stop = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsGenerating(false);
    setActivity(null);
  }, []);

  const clear = useCallback(() => {
    stop();
    setMessages([]);
    setError(null);
  }, [stop]);

  const send = useCallback(
    (text: string) => {
      const content = text.trim();
      if (!content || isGenerating) return;
      if (!modelId) {
        setError('Choose a model first.');
        return;
      }
      const userMsg: CopilotMessage = { id: `u-${Date.now()}`, role: 'user', content };
      const assistantId = `a-${Date.now()}`;
      const history = [...messages, userMsg].map(({ role, content: c }) => ({ role, content: c }));
      setMessages((prev) => [...prev, userMsg, { id: assistantId, role: 'assistant', content: '', actions: [] }]);
      setIsGenerating(true);
      setError(null);

      const controller = new AbortController();
      abortRef.current?.abort();
      abortRef.current = controller;
      const current = wsRef.current;
      const screen = buildScreenContext(current.getActive(), current.workspaces, current.highlight?.panelId);
      const turn: BridgeTurn = { switched: false };
      let pending: { name: string; arguments: Record<string, unknown> } | null = null;

      const patch = (fn: (m: CopilotMessage) => CopilotMessage) =>
        setMessages((prev) => prev.map((m) => (m.id === assistantId ? fn(m) : m)));

      const handle = (event: Record<string, unknown>) => {
        if (event.tool_call) {
          const call = event.tool_call as { name: string; arguments?: Record<string, unknown> };
          if (call.name.startsWith('ui_')) {
            pending = { name: call.name, arguments: call.arguments ?? {} };
            setActivity('Working on your screen');
          } else {
            setActivity(DATA_TOOL_LABELS[call.name] ?? 'Retrieving data');
          }
        }
        if (event.tool_result) {
          const result = event.tool_result as { name: string; ok: boolean };
          if (pending && pending.name === result.name) {
            if (result.ok) {
              const done = applyUiToolCall(wsRef.current, turn, pending.name, pending.arguments);
              patch((m) => ({ ...m, actions: [...(m.actions ?? []), done] }));
            }
            pending = null;
          }
        }
        if (typeof event.token === 'string') {
          setActivity(null);
          const token = event.token;
          patch((m) => ({ ...m, content: m.content + token }));
        }
        if (typeof event.error === 'string') setError(event.error);
      };

      (async () => {
        try {
          const res = await fetch(`${API_BASE_URL}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              messages: history,
              contextLabel: `Workspace "${screen.workspace}"`,
              model_id: modelId,
              screen,
              copilotMode: mode,
            }),
            signal: controller.signal,
          });
          if (!res.ok || !res.body) throw new Error(`The assistant is not reachable (HTTP ${res.status}).`);
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() ?? '';
            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed.startsWith('data: ')) continue;
              try {
                handle(JSON.parse(trimmed.slice(6)));
              } catch {
                // Skip a malformed line; the stream continues.
              }
            }
          }
        } catch (e) {
          if ((e as Error).name !== 'AbortError') setError((e as Error).message || 'Connection failed');
        } finally {
          if (abortRef.current === controller) abortRef.current = null;
          setIsGenerating(false);
          setActivity(null);
          // Drop an empty answer bubble (error or stop before any text).
          setMessages((prev) =>
            prev.filter((m) => m.id !== assistantId || m.content.trim() !== '' || (m.actions?.length ?? 0) > 0),
          );
        }
      })();
    },
    [isGenerating, messages, modelId, mode],
  );

  return { messages, send, stop, clear, isGenerating, activity, error };
}
