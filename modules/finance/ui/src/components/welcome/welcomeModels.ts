// The models the welcome page shows, with the same provider logos as the
// model picker in the app's composer (lib/modelProviderIcons). A local model
// has no provider logo; it gets a plain chip icon.
import type { ComponentType } from 'react';
import { Cpu } from 'lucide-react';
import { ClaudeIcon, DeepSeekIcon, GeminiIcon, MoonshotIcon, OpenAiIcon } from '@/lib/modelProviderIcons';

export interface WelcomeModel {
  id: string;
  name: string;
  /** How it is reached, for the model card. */
  note: string;
  /** How the composer's model chip names it. */
  chip: string;
  Icon: ComponentType<{ className?: string }>;
}

export const WELCOME_MODELS: WelcomeModel[] = [
  { id: 'local', name: 'Local model', note: 'Ollama, offline', chip: 'Qwen 3, local', Icon: Cpu },
  { id: 'claude', name: 'Claude', note: 'Plan or key', chip: 'Claude', Icon: ClaudeIcon },
  { id: 'chatgpt', name: 'ChatGPT', note: 'Plan or key', chip: 'ChatGPT', Icon: OpenAiIcon },
  { id: 'gemini', name: 'Gemini', note: 'API key', chip: 'Gemini', Icon: GeminiIcon },
  { id: 'deepseek', name: 'DeepSeek', note: 'API key', chip: 'DeepSeek', Icon: DeepSeekIcon },
  { id: 'kimi', name: 'Kimi', note: 'API key', chip: 'Kimi', Icon: MoonshotIcon },
];
