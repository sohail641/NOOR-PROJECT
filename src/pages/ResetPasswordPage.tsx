import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, MoonStar } from 'lucide-react';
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
    <div className="flex min-h-screen items-center justify-center bg-noor-background px-4">
      <div className="w-full max-w-sm">
        <div className="mb-10 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-noor-gold/30 bg-noor-card shadow-gold">
            <MoonStar className="h-8 w-8 text-noor-gold" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-widest gold-gradient-text">NOOR</h1>
          <p className="mt-2 text-sm text-noor-ink-secondary">Choose a new password for your account</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-noor-border bg-noor-surface p-6">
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
          {error && <p className="text-sm text-noor-error">{error}</p>}
          {done && <p className="text-sm text-noor-success">Password updated. Redirecting…</p>}
          <Button type="submit" fullWidth size="lg" disabled={busy || done}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Update password'}
          </Button>
          <Link
            to="/auth"
            className="block w-full text-center text-sm text-noor-ink-secondary transition-colors hover:text-noor-gold-light"
          >
            Back to sign in
          </Link>
        </form>
      </div>
    </div>
  );
}
