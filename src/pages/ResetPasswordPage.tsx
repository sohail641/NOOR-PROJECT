import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { Button, Input } from '@/components/ui';

export const MIN_PASSWORD_LENGTH = 12;

export function ResetPasswordPage() {
  const { updatePassword } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`);
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setBusy(true);
    const { error: err } = await updatePassword(password);
    setBusy(false);

    if (err) {
      setError(err);
      return;
    }

    setDone(true);
    setTimeout(() => navigate('/', { replace: true }), 1200);
  }

  return (
    <div className="grid min-h-screen bg-noor-background lg:grid-cols-2">
      <div className="relative flex flex-col justify-between overflow-hidden bg-noor-sidebar px-8 py-10 sm:px-14 sm:py-14">
        <img
          src="/assets/signin-ornament.svg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 opacity-90 sm:h-[520px] sm:w-[520px]"
        />
        <div className="relative z-10 flex items-center gap-3">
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
        <div className="relative z-10 mt-12 max-w-md lg:mt-0">
          <p className="font-fraunces text-2xl font-bold leading-[1.3] tracking-[-0.5px] text-noor-sidebar-light sm:text-[34px]">
            Choose a strong password for your private journal.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center px-5 py-12 sm:px-12 lg:px-20">
        <div className="w-full max-w-[440px]">
          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-[16px] border border-noor-border bg-noor-card p-7 shadow-card"
          >
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[1.45px] text-noor-ink-primary">
                Account recovery
              </p>
              <h2 className="mt-1.5 font-fraunces text-[28px] font-bold text-noor-ink-primary">
                Update password
              </h2>
              <p className="mt-1 text-[13px] text-noor-ink-secondary">
                Choose a new password for your account.
              </p>
            </div>
            <Input
              label={`New password (min ${MIN_PASSWORD_LENGTH} characters)`}
              type="password"
              value={password}
              onChange={setPassword}
              placeholder="••••••••••••"
            />
            <Input
              label="Confirm new password"
              type="password"
              value={confirm}
              onChange={setConfirm}
              placeholder="••••••••••••"
            />
            {error && <p className="text-sm font-medium text-noor-error">{error}</p>}
            {done && <p className="text-sm font-medium text-noor-success">Password updated. Redirecting…</p>}
            <Button type="submit" fullWidth disabled={busy || done}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Update password'}
            </Button>
            <Link
              to="/auth"
              className="block w-full pt-1 text-center text-xs font-medium text-noor-ink-secondary hover:text-noor-ink-primary"
            >
              Back to sign in
            </Link>
          </form>
        </div>
      </div>
    </div>
  );
}
