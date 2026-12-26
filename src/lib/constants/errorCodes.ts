export const APP_ERROR_CODES = {
  AUTH_REQUIRED: 'AUTH_REQUIRED',
  INSUFFICIENT_TOKENS: 'INSUFFICIENT_TOKENS',
  AI_UNAVAILABLE: 'AI_UNAVAILABLE',
  AI_RATE_LIMIT: 'AI_RATE_LIMIT',
  AI_INVALID_RESPONSE: 'AI_INVALID_RESPONSE',
  AI_EMPTY_RESPONSE: 'AI_EMPTY_RESPONSE',
  IMAGE_GENERATION_FAILED: 'IMAGE_GENERATION_FAILED',
  MESSAGE_TOO_LONG: 'MESSAGE_TOO_LONG',
  RATE_LIMITED: 'RATE_LIMITED',
  CHECKOUT_FAILED: 'CHECKOUT_FAILED',
  PAYMENT_PENDING: 'PAYMENT_PENDING',
  NETWORK_ERROR: 'NETWORK_ERROR',
  CONFIG_MISSING: 'CONFIG_MISSING',
  SHARE_UNSUPPORTED: 'SHARE_UNSUPPORTED',
  DOWNLOAD_FAILED: 'DOWNLOAD_FAILED',
  UNKNOWN: 'UNKNOWN',
} as const;

export type AppErrorCode = (typeof APP_ERROR_CODES)[keyof typeof APP_ERROR_CODES];

export class AppError extends Error {
  public readonly code: AppErrorCode;
  public readonly retryable: boolean;

  constructor(code: AppErrorCode, message: string, options?: { retryable?: boolean }) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.retryable = options?.retryable ?? false;
  }
}

export function mapUnknownErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (error instanceof AppError) {
    return error.message;
  }
  if (typeof error === 'object' && error !== null) {
    const record = error as { code?: unknown; message?: unknown };
    const code = typeof record.code === 'string' ? record.code : '';
    if (code.includes('unauthenticated')) {
      return 'Please sign in to continue.';
    }
    if (code.includes('resource-exhausted')) {
      return 'You have reached a temporary limit. Please pause a moment and try again.';
    }
    if (code.includes('failed-precondition')) {
      return typeof record.message === 'string' && !record.message.includes('http')
        ? record.message
        : 'This action cannot be completed right now.';
    }
    if (code.includes('network') || code.includes('unavailable')) {
      return 'We had trouble reaching the service. Check your connection and try again.';
    }
    if (code.includes('invalid-credential') || code.includes('wrong-password')) {
      return 'That email or password does not match our records.';
    }
    if (code.includes('email-already-in-use')) {
      return 'An account already exists with this email. Try signing in instead.';
    }
    if (code.includes('weak-password')) {
      return 'Please choose a password with at least 6 characters.';
    }
    if (code.includes('popup-closed-by-user')) {
      return 'Sign-in was canceled before finishing.';
    }
  }
  return fallback;
}
