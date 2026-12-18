import { useState } from 'react';
import { Loader2 } from 'lucide-react';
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
    <div className="grid min-h-screen bg-noor-background lg:grid-cols-2">
      {/* Left espresso brand panel */}
      <div className="relative flex flex-col justify-between overflow-hidden bg-noor-sidebar px-8 py-10 sm:px-14 sm:py-14">
        <img
          src="/assets/signin-ornament.svg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 opacity-90 sm:h-[520px] sm:w-[520px]"
        />
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <img src="/assets/noor-brand-mark.svg" alt="NOOR" className="h-9 w-9" />
            <div>
              <h1 className="font-fraunces text-[32px] font-bold leading-none tracking-[7px] text-noor-amber sm:text-[37px]">
                NOOR
              </h1>
              <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-[1.45px] text-noor-sidebar-muted">
                Your personal Islamic companion
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 mt-12 max-w-md lg:mt-0">
          <p className="font-fraunces text-2xl font-bold leading-[1.3] tracking-[-0.5px] text-noor-sidebar-light sm:text-[34px]">
            A quieter, more intentional journey of remembrance.
          </p>
          <p className="mt-3 text-[13px] leading-relaxed text-noor-sidebar-muted">
            A private space for worship, reflection, and steady practice.
          </p>
        </div>
      </div>

      {/* Right cream sign-in panel */}
      <div className="flex items-center justify-center px-5 py-12 sm:px-12 lg:px-20">
        <div className="w-full max-w-[440px]">
          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-[16px] border border-noor-border bg-noor-card p-7 shadow-card"
          >
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[1.45px] text-noor-ink-primary">
                Private access
              </p>
              <h2 className="mt-1.5 font-fraunces text-[30px] font-bold leading-[35px] tracking-[-0.5px] text-noor-ink-primary">
                {mode === 'forgot'
                  ? 'Reset password'
                  : mode === 'signup' && ALLOW_SIGNUP
                    ? 'Create account'
                    : 'Welcome to NOOR'}
              </h2>
              <p className="mt-1.5 text-[13px] text-noor-ink-secondary">
                {mode === 'forgot'
                  ? 'Enter your email to receive a password reset link.'
                  : 'Sign in to your private worship journal.'}
              </p>
            </div>

            <Input
              label="Email address"
              type="email"
              value={email}
              onChange={setEmail}
              placeholder="you@example.com"
            />
            {mode !== 'forgot' && (
              <Input
                label="Password"
                type="password"
                value={password}
                onChange={setPassword}
                placeholder="Enter your password"
              />
            )}

            {mode === 'signin' && (
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <span className="text-[11px] text-noor-ink-secondary">
                  Use a trusted device to sign in.
                </span>
                <button
                  type="button"
                  onClick={() => switchMode('forgot')}
                  className="text-[11px] font-medium text-noor-ink-primary underline-offset-4 hover:underline"
                >
                  Forgot password?
                </button>
              </div>
            )}

            {error && <p className="text-sm font-medium text-noor-error">{error}</p>}
            {info && <p className="text-sm font-medium text-noor-success">{info}</p>}

            <Button type="submit" fullWidth disabled={busy}>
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

            {mode === 'forgot' && (
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="w-full pt-1 text-center text-xs font-medium text-noor-ink-secondary hover:text-noor-ink-primary"
              >
                Back to sign in
              </button>
            )}

            {ALLOW_SIGNUP && mode !== 'forgot' && (
              <>
                <div className="h-px w-full bg-noor-border" />
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-noor-ink-secondary">
                    {mode === 'signin' ? 'New to NOOR?' : 'Already have an account?'}
                  </span>
                  <button
                    type="button"
                    onClick={() => switchMode(mode === 'signin' ? 'signup' : 'signin')}
                    className="font-semibold text-noor-ink-primary underline-offset-4 hover:underline"
                  >
                    {mode === 'signin' ? 'Set up your private account' : 'Sign in'}
                  </button>
                </div>
              </>
            )}
          </form>

          <p className="mt-5 text-center text-xs text-noor-ink-secondary">
            NOOR is a private companion for personal worship. Your records belong to you alone.
          </p>
        </div>
      </div>
    </div>
  );
}
