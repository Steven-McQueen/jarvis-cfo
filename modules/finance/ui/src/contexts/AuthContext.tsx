import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useIdleTimeout } from '@/hooks/useIdleTimeout';
import { SessionTimeoutWarning } from '@/components/auth/SessionTimeoutWarning';
import { toast } from 'sonner';
import { JARVIS_LOCAL_MODE, LOCAL_USER } from '@/config/localMode';

// Session timeout configuration
const SESSION_TIMEOUT = 15 * 60 * 1000; // 15 minutes
const WARNING_TIME = 60 * 1000; // 1 minute warning before timeout

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ error: Error | null }>;
  signup: (email: string, password: string) => Promise<{ error: Error | null }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  // Jarvis CFO: in Jarvis there is no finance login, so start signed in as the local user.
  const [user, setUser] = useState<User | null>(JARVIS_LOCAL_MODE ? LOCAL_USER : null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(!JARVIS_LOCAL_MODE);
  const [showTimeoutWarning, setShowTimeoutWarning] = useState(false);

  useEffect(() => {
    if (JARVIS_LOCAL_MODE) return;
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setIsLoading(false);
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setIsLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const logout = useCallback(async () => {
    if (JARVIS_LOCAL_MODE) return;
    await supabase.auth.signOut();
    setShowTimeoutWarning(false);
  }, []);

  const handleIdleTimeout = useCallback(() => {
    setShowTimeoutWarning(false);
    logout();
    toast.info('You have been logged out due to inactivity');
  }, [logout]);

  const handleWarning = useCallback(() => {
    setShowTimeoutWarning(true);
  }, []);

  const { remainingTime, resetTimer } = useIdleTimeout({
    timeout: SESSION_TIMEOUT,
    warningTime: WARNING_TIME,
    onIdle: handleIdleTimeout,
    onWarning: handleWarning,
    enabled: !!user && !JARVIS_LOCAL_MODE, // Only when logged in; Jarvis has no idle logout
  });

  const handleContinueSession = useCallback(() => {
    setShowTimeoutWarning(false);
    resetTimer();
  }, [resetTimer]);

  const login = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error: error as Error | null };
  };

  const signup = async (email: string, password: string) => {
    const redirectUrl = `${window.location.origin}${import.meta.env.BASE_URL}`;
    
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
      },
    });
    return { error: error as Error | null };
  };

  return (
    <AuthContext.Provider value={{ user, session, isLoading, login, signup, logout }}>
      {children}
      <SessionTimeoutWarning
        open={showTimeoutWarning}
        remainingTime={remainingTime}
        onContinue={handleContinueSession}
      />
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
