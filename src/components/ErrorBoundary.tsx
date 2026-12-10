import { Component, type ErrorInfo, type ReactNode } from 'react';
import { MoonStar } from 'lucide-react';
import { Button } from '@/components/ui';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled application error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-noor-background px-4 text-center">
          <div className="w-full max-w-sm rounded-2xl border border-noor-border bg-noor-surface p-6">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-noor-gold/30 bg-noor-card">
              <MoonStar className="h-6 w-6 text-noor-gold" />
            </div>
            <h1 className="text-lg font-bold text-noor-ink-primary">Something went wrong</h1>
            <p className="mt-2 text-sm text-noor-ink-secondary">
              NOOR encountered an unexpected error. Your saved records remain safe.
            </p>
            <Button className="mt-6" fullWidth onClick={() => window.location.reload()}>
              Reload NOOR
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
