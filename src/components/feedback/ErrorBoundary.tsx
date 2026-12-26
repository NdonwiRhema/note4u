import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled UI error:', error.message, info.componentStack);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper p-6">
        <div className="w-full max-w-md rounded-[var(--radius-xl)] border border-border bg-ivory p-8 text-center shadow-[var(--shadow-sm)]">
          <h1 className="font-display text-3xl text-ink">Something stepped out of line.</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            We hit an unexpected issue while showing this page. Refreshing usually brings
            everything back cleanly.
          </p>
          <Button
            className="mt-6"
            onClick={() => {
              this.setState({ hasError: false });
              window.location.assign('/');
            }}
          >
            Return home
          </Button>
        </div>
      </div>
    );
  }
}
