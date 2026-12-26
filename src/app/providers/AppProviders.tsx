import type { ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';
import { AuthProvider } from './AuthProvider';
import { QueryProvider } from './QueryProvider';
import { ToastProvider } from '@/components/feedback/ToastProvider';
import { ErrorBoundary } from '@/components/feedback/ErrorBoundary';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <QueryProvider>
          <ToastProvider>
            <AuthProvider>{children}</AuthProvider>
          </ToastProvider>
        </QueryProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
