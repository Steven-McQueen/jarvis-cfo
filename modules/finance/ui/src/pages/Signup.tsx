import { useState } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AuthStage } from '@/components/auth/AuthStage';
import { GlassButton } from '@/components/motion/GlassButton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, AlertCircle, CheckCircle } from 'lucide-react';
import { z } from 'zod';

const signupSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

export default function Signup() {
  const { user, isLoading: authLoading, signup } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Redirect if already authenticated
  if (authLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validate input
    const result = signupSchema.safeParse({ email, password, confirmPassword });
    if (!result.success) {
      setError(result.error.errors[0].message);
      return;
    }

    setIsLoading(true);

    const { error: signupError } = await signup(email, password);

    if (signupError) {
      // Handle specific error messages
      if (signupError.message.includes('already registered')) {
        setError('This email is already registered. Please log in instead.');
      } else {
        setError(signupError.message);
      }
      setIsLoading(false);
    } else {
      setSuccess(true);
      setIsLoading(false);
    }
  };

  if (success) {
    return (
      <AuthStage
        lead="Account created."
        follow="One step left."
        intro="Check your email for a confirmation link, then sign in."
        footer={null}
      >
        <div className="flex items-center gap-3 rounded-lg border border-border bg-card/60 px-4 py-3 text-sm text-muted-foreground">
          <CheckCircle className="h-4 w-4 flex-none text-ember" strokeWidth={1.8} />
          We sent it to {email}.
        </div>
        <GlassButton finish="ember" size="lg" className="mt-6 w-full" asChild>
          <Link to="/login">Go to sign in</Link>
        </GlassButton>
      </AuthStage>
    );
  }

  return (
    <AuthStage
      lead="Start here."
      follow="One account, your machine."
      intro="Create an account to keep your workspace and watchlist."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="text-foreground underline decoration-ember/60 underline-offset-4 hover:decoration-ember">
            Sign in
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
                autoComplete="new-password"
                className="h-11 bg-card/60"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword" className="font-label text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground">Confirm password</Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={isLoading}
                autoComplete="new-password"
                className="h-11 bg-card/60"
              />
            </div>
        <GlassButton type="submit" finish="ember" size="lg" className="mt-2 w-full" disabled={isLoading}>
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Creating account
            </>
          ) : (
            'Sign up'
          )}
        </GlassButton>
      </form>
    </AuthStage>
  );
}
