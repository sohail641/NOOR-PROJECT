import { useState } from 'react';
import { MoonStar, Loader2 } from 'lucide-react';
import { ALLOW_SIGNUP, useAuth } from '@/lib/auth';
import { Button, Input } from '@/components/ui';

type AuthMode = 'signin' | 'signup' | 'forgot';

const RESET_CONFIRMATION_MESSAGE =
  'If an account exists for that email address, a password reset link has been sent.';

export function AuthScreen() {
  const { signIn, signUp, requestPasswordReset } = useAuth();
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  function switchMode(next: AuthMode) {
    setMode(next);
    setError(null);
    setInfo(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);

    if (mode === 'forgot') {
      if (!email.trim()) {
        setError('Please enter your email address.');
        setBusy(false);
        return;
      }
      await requestPasswordReset(email.trim());
      setInfo(RESET_CONFIRMATION_MESSAGE);
      setBusy(false);
      return;
    }

    if (mode === 'signup' && ALLOW_SIGNUP) {
      const { error: err } = await signUp(email, password);
      if (err) setError(err);
      else setInfo('Account created. You are signed in.');
      setBusy(false);
      return;
    }

    const { error: err } = await signIn(email, password);
    if (err) setError(err);
    setBusy(false);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-noor-background px-4">
      <div className="w-full max-w-sm">
        <div className="mb-10 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-noor-gold/30 bg-noor-card shadow-gold">
            <MoonStar className="h-8 w-8 text-noor-gold" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-widest gold-gradient-text">NOOR</h1>
          <p className="mt-2 text-sm text-noor-ink-secondary">A quieter, more intentional journey of remembrance</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-noor-border bg-noor-surface p-6">
          <Input label="Email" type="email" value={email} onChange={setEmail} placeholder="you@example.com" />
          {mode !== 'forgot' && (
            <Input label="Password" type="password" value={password} onChange={setPassword} placeholder="••••••••" />
          )}
          {error && <p className="text-sm text-noor-error">{error}</p>}
          {info && <p className="text-sm text-noor-success">{info}</p>}
          <Button type="submit" fullWidth size="lg" disabled={busy}>
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : mode === 'forgot' ? (
              'Send reset link'
            ) : mode === 'signup' && ALLOW_SIGNUP ? (
              'Create account'
            ) : (
              'Sign in'
            )}
          </Button>

          {mode === 'signin' && (
            <button
              type="button"
              onClick={() => switchMode('forgot')}
              className="w-full text-center text-xs text-noor-ink-secondary transition-colors hover:text-noor-gold-light"
            >
              Forgot password?
            </button>
          )}

          {mode === 'forgot' && (
            <button
              type="button"
              onClick={() => switchMode('signin')}
              className="w-full text-center text-sm text-noor-ink-secondary transition-colors hover:text-noor-gold-light"
            >
              Back to sign in
            </button>
          )}

          {ALLOW_SIGNUP && mode !== 'forgot' && (
            <button
              type="button"
              onClick={() => switchMode(mode === 'signin' ? 'signup' : 'signin')}
              className="w-full text-center text-sm text-noor-ink-secondary transition-colors hover:text-noor-gold-light"
            >
              {mode === 'signin' ? 'First time? Create your private account' : 'Already have an account? Sign in'}
            </button>
          )}
        </form>

        <p className="mt-6 text-center text-xs leading-relaxed text-noor-ink-secondary/70">
          NOOR is a private companion for personal worship.
          <br />
          Your records belong to you alone.
        </p>
      </div>
    </div>
  );
}
