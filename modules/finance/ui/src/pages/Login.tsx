import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AuthStage } from '@/components/auth/AuthStage';
import { GlassButton } from '@/components/motion/GlassButton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, AlertCircle } from 'lucide-react';
import { z } from 'zod';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export default function Login() {
  const { user, isLoading: authLoading, login } = useAuth();
  const location = useLocation();
  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Redirect if already authenticated
  if (authLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-ember" />
      </div>
    );
  }

  if (user) {
    return <Navigate to={from} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validate input
    const result = loginSchema.safeParse({ email, password });
    if (!result.success) {
      setError(result.error.errors[0].message);
      return;
    }

    setIsLoading(true);

    const { error: loginError } = await login(email, password);

    if (loginError) {
      // Handle specific error messages
      if (loginError.message.includes('Invalid login credentials')) {
        setError('Invalid email or password. Please try again.');
      } else if (loginError.message.includes('Email not confirmed')) {
        setError('Please confirm your email address before logging in.');
      } else {
        setError(loginError.message);
      }
      setIsLoading(false);
    }
  };

  return (
    <AuthStage
      lead="Welcome back."
      follow="Your reports kept going."
      intro="Sign in to open your workspace."
      footer={
        <>
          No account yet?{' '}
          <Link to="/signup" className="text-foreground underline decoration-ember/60 underline-offset-4 hover:decoration-ember">
            Create one
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <Alert variant="destructive" className="border-negative/50 bg-negative/10">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <div className="space-y-2">
              <Label htmlFor="email" className="font-label text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
                autoComplete="email"
                className="h-11 bg-card/60"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="font-label text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
                autoComplete="current-password"
                className="h-11 bg-card/60"
              />
            </div>
        <GlassButton type="submit" finish="ember" size="lg" className="mt-2 w-full" disabled={isLoading}>
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Signing in
            </>
          ) : (
            'Sign in'
          )}
        </GlassButton>
      </form>
    </AuthStage>
  );
}
