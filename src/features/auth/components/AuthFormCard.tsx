import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { mapUnknownErrorMessage } from '@/lib/constants/errorCodes';
import {
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
  type ResetPasswordInput,
  type SignInInput,
  type SignUpInput,
} from '@/features/auth/schemas/authSchemas';

type AuthMode = 'signin' | 'signup' | 'reset';

export interface AuthFormCardProps {
  onSuccess?: () => void;
  initialMode?: AuthMode;
}

export function AuthFormCard({ onSuccess, initialMode = 'signin' }: AuthFormCardProps) {
  const { signInWithGoogle, signInWithEmail, signUpWithEmail, resetPassword, isConfigured } =
    useAuth();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);

  const signInForm = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  });

  const signUpForm = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { displayName: '', email: '', password: '' },
  });

  const resetForm = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { email: '' },
  });

  const switchMode = (nextMode: AuthMode) => {
    setFormError(null);
    setResetSent(false);
    setMode(nextMode);
  };

  const handleGoogle = async () => {
    setFormError(null);
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
      onSuccess?.();
    } catch (error) {
      setFormError(mapUnknownErrorMessage(error, 'Could not complete Google sign-in.'));
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSignIn = signInForm.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await signInWithEmail(values.email, values.password);
      onSuccess?.();
    } catch (error) {
      setFormError(mapUnknownErrorMessage(error, 'Could not sign you in.'));
    }
  });

  const handleSignUp = signUpForm.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await signUpWithEmail(values.displayName, values.email, values.password);
      onSuccess?.();
    } catch (error) {
      setFormError(mapUnknownErrorMessage(error, 'Could not create your account.'));
    }
  });

  const handleReset = resetForm.handleSubmit(async (values) => {
    setFormError(null);
    setResetSent(false);
    try {
      await resetPassword(values.email);
      setResetSent(true);
    } catch (error) {
      setFormError(mapUnknownErrorMessage(error, 'Could not send reset email.'));
    }
  });

  return (
    <div className="w-full max-w-md rounded-[var(--radius-xl)] border border-border bg-ivory p-6 shadow-[var(--shadow-md)] sm:p-8">
      <div className="mb-6 text-center">
        <p className="text-xs font-medium tracking-[0.18em] text-amber uppercase">
          Note You Deserve
        </p>
        <h1 className="mt-2 font-display text-3xl font-medium text-ink">
          {mode === 'signin' && 'Welcome back'}
          {mode === 'signup' && 'Create your quiet desk'}
          {mode === 'reset' && 'Reset your password'}
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          {mode === 'signin' && 'Sign in to write, save, and download your personal notes.'}
          {mode === 'signup' && 'Start with your own private space for handwritten keepsakes.'}
          {mode === 'reset' && 'Enter your email and we will send a password reset link.'}
        </p>
      </div>

      {!isConfigured && (
        <div
          role="status"
          className="mb-5 flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-warning)]/30 bg-[var(--color-warning-bg)] p-3 text-xs leading-relaxed text-[var(--color-warning)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            Firebase client keys are not configured in this environment yet. Copy{' '}
            <code className="font-mono">.env.example</code> to{' '}
            <code className="font-mono">.env</code> and add your Firebase project credentials to
            enable authentication.
          </p>
        </div>
      )}

      {formError && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-danger)]/25 bg-[var(--color-danger-bg)] p-3 text-sm text-[var(--color-danger)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      {resetSent && (
        <div
          role="status"
          className="mb-4 flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-success)]/25 bg-[var(--color-success-bg)] p-3 text-sm text-[var(--color-success)]"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>If an account matches that email, a reset link is on its way.</span>
        </div>
      )}

      {mode !== 'reset' && (
        <>
          <Button
            variant="outline"
            fullWidth
            size="lg"
            loading={googleLoading}
            onClick={() => void handleGoogle()}
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3.01h3.88c2.27-2.09 3.58-5.17 3.58-8.84Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.88-3.01c-1.07.72-2.44 1.15-4.05 1.15-3.12 0-5.76-2.11-6.7-4.95H1.3v3.1A12 12 0 0 0 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.3 14.29A7.18 7.18 0 0 1 4.92 12c0-.8.14-1.57.38-2.29V6.61H1.3A12 12 0 0 0 0 12c0 1.94.46 3.77 1.3 5.39l4-3.1Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.3 6.61l4 3.1c.94-2.84 3.58-4.95 6.7-4.95Z"
              />
            </svg>
            Continue with Google
          </Button>

          <div className="my-5 flex items-center gap-3 text-xs text-muted">
            <span className="h-px flex-1 bg-border" />
            <span>or use email</span>
            <span className="h-px flex-1 bg-border" />
          </div>
        </>
      )}

      {mode === 'signin' && (
        <form onSubmit={(e) => void handleSignIn(e)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="signin-email" className="text-sm font-medium text-ink">
              Email
            </label>
            <Input
              id="signin-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              {...signInForm.register('email')}
            />
            {signInForm.formState.errors.email && (
              <p className="text-xs text-[var(--color-danger)]">
                {signInForm.formState.errors.email.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="signin-password" className="text-sm font-medium text-ink">
                Password
              </label>
              <button
                type="button"
                onClick={() => switchMode('reset')}
                className="cursor-pointer text-xs font-medium text-amber hover:text-amber-hover"
              >
                Forgot password?
              </button>
            </div>
            <Input
              id="signin-password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              {...signInForm.register('password')}
            />
            {signInForm.formState.errors.password && (
              <p className="text-xs text-[var(--color-danger)]">
                {signInForm.formState.errors.password.message}
              </p>
            )}
          </div>

          <Button type="submit" fullWidth size="lg" loading={signInForm.formState.isSubmitting}>
            Sign in
          </Button>
        </form>
      )}

      {mode === 'signup' && (
        <form onSubmit={(e) => void handleSignUp(e)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="signup-name" className="text-sm font-medium text-ink">
              Your name
            </label>
            <Input
              id="signup-name"
              autoComplete="name"
              placeholder="Maya"
              {...signUpForm.register('displayName')}
            />
            {signUpForm.formState.errors.displayName && (
              <p className="text-xs text-[var(--color-danger)]">
                {signUpForm.formState.errors.displayName.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="signup-email" className="text-sm font-medium text-ink">
              Email
            </label>
            <Input
              id="signup-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              {...signUpForm.register('email')}
            />
            {signUpForm.formState.errors.email && (
              <p className="text-xs text-[var(--color-danger)]">
                {signUpForm.formState.errors.email.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="signup-password" className="text-sm font-medium text-ink">
              Password
            </label>
            <Input
              id="signup-password"
              type="password"
              autoComplete="new-password"
              placeholder="At least 6 characters"
              {...signUpForm.register('password')}
            />
            {signUpForm.formState.errors.password && (
              <p className="text-xs text-[var(--color-danger)]">
                {signUpForm.formState.errors.password.message}
              </p>
            )}
          </div>

          <Button type="submit" fullWidth size="lg" loading={signUpForm.formState.isSubmitting}>
            Create account
          </Button>
        </form>
      )}

      {mode === 'reset' && (
        <form onSubmit={(e) => void handleReset(e)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="reset-email" className="text-sm font-medium text-ink">
              Email
            </label>
            <Input
              id="reset-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              {...resetForm.register('email')}
            />
            {resetForm.formState.errors.email && (
              <p className="text-xs text-[var(--color-danger)]">
                {resetForm.formState.errors.email.message}
              </p>
            )}
          </div>

          <Button type="submit" fullWidth size="lg" loading={resetForm.formState.isSubmitting}>
            Send reset link
          </Button>
        </form>
      )}

      <div className="mt-6 text-center text-sm text-muted">
        {mode === 'signin' && (
          <>
            New here?{' '}
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className="cursor-pointer font-medium text-ink underline decoration-amber/60 underline-offset-4 hover:text-amber"
            >
              Create an account
            </button>
          </>
        )}
        {mode === 'signup' && (
          <>
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => switchMode('signin')}
              className="cursor-pointer font-medium text-ink underline decoration-amber/60 underline-offset-4 hover:text-amber"
            >
              Sign in
            </button>
          </>
        )}
        {mode === 'reset' && (
          <button
            type="button"
            onClick={() => switchMode('signin')}
            className="cursor-pointer font-medium text-ink underline decoration-amber/60 underline-offset-4 hover:text-amber"
          >
            Back to sign in
          </button>
        )}
      </div>
    </div>
  );
}
