import { createContext, useContext } from 'react';
import type { SendOptions } from './copilot/useCopilot';

/**
 * Lets any part of the Workspace page talk to the AI: a module's Explain
 * and Dig deeper buttons, suggestion cards, the goal prompt. Provided by
 * pages/Workspace.tsx, which owns the conversation.
 */
export interface AskApi {
  /** Send a message to the AI now. False when no model is chosen yet. */
  ask: (text: string, opts?: SendOptions) => boolean;
  /** Put text in the composer for the user to finish, and focus it. */
  prefill: (text: string) => void;
  /** True while the AI is answering. */
  busy: boolean;
  /** What the AI is doing right now, e.g. "Read fundamentals for NVDA". */
  live: string | null;
}

export const AskContext = createContext<AskApi>({ ask: () => false, prefill: () => {}, busy: false, live: null });

export function useAsk(): AskApi {
  return useContext(AskContext);
}
