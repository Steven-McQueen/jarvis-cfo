import type { User } from "@supabase/supabase-js";

/**
 * Jarvis CFO: inside Jarvis (the "jarvis" build) there is no separate finance
 * login. Jarvis is the front door, and the backend treats token-less requests
 * from this machine as one local user (JARVIS_CFO_LOCAL_MODE in backend/config.py).
 * The standalone AlphaStream build keeps its Supabase login.
 */
export const JARVIS_LOCAL_MODE = import.meta.env.MODE === "jarvis";

export const LOCAL_USER = {
  id: "jarvis-local",
  email: "jarvis@local",
  aud: "authenticated",
  app_metadata: {},
  user_metadata: { name: "Jarvis" },
  created_at: new Date(0).toISOString(),
} as unknown as User;
