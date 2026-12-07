import { useCallback, useEffect, useState } from 'react';
import { fetchComposerModels, type ChatModelApiEntry } from '@/lib/aiConfigApi';
import { configToComposerModels, getChatModelConfig } from '@/lib/chatModelConfigStorage';
import type { ChatModelDefinition } from '@/config/chatModels';
import { CHAT_MODELS } from '@/config/chatModels';

let composerRevision = 0;
const composerListeners = new Set<() => void>();

export function bumpComposerRevision(): void {
  composerRevision += 1;
  composerListeners.forEach((l) => l());
}

function subscribeComposerRevision(listener: () => void): () => void {
  composerListeners.add(listener);
  return () => composerListeners.delete(listener);
}

function apiToDefinitions(models: ChatModelApiEntry[]): ChatModelDefinition[] {
  return models.map((m) => ({
    model_id: m.id,
    label: m.display_label,
    provider: m.provider as ChatModelDefinition['provider'],
    provider_model_name: '',
    enabled: true,
  }));
}

function localFallback(): ChatModelDefinition[] {
  const fromConfig = configToComposerModels(getChatModelConfig()).map((m) => ({
    model_id: m.model_id,
    label: m.label,
    provider: m.provider,
    provider_model_name: m.provider_model_name,
    enabled: m.enabled,
  }));
  if (fromConfig.length > 0) return fromConfig;
  return CHAT_MODELS.filter((m) => m.enabled);
}

export function useComposerChatModels() {
  // Jarvis CFO: start empty (the menu shows Loading) rather than with the
  // stored fallback list, whose ids the backend may no longer offer.
  const [models, setModels] = useState<ChatModelDefinition[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async (): Promise<boolean> => {
    setIsLoading(true);
    try {
      const apiModels = await fetchComposerModels();
      if (apiModels.length > 0) {
        setModels(apiToDefinitions(apiModels));
      } else {
        setModels(localFallback());
      }
      return true;
    } catch {
      setModels(localFallback());
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Jarvis CFO: a backend that is still starting fails the first request.
  // Keep asking (5 s, then backing off to once a minute), so the menu does not stay on the stored
  // fallback list, whose ids the backend may no longer know.
  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const attempt = async (n: number) => {
      const ok = await refresh();
      if (!ok && !cancelled) timer = setTimeout(() => void attempt(n + 1), Math.min(5000 * 2 ** n, 60_000));
    };
    void attempt(0);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [refresh]);

  useEffect(() => {
    return subscribeComposerRevision(() => {
      refresh();
    });
  }, [refresh]);

  return { models, isLoading, refresh };
}
