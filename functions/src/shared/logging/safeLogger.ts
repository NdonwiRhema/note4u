import * as logger from 'firebase-functions/logger';

/**
 * Structured logger wrapper that avoids emitting raw private note text or secrets.
 */
export function logInfo(event: string, data: Record<string, string | number | boolean | null | undefined> = {}): void {
  logger.info(event, data);
}

export function logWarn(event: string, data: Record<string, string | number | boolean | null | undefined> = {}): void {
  logger.warn(event, data);
}

export function logError(
  event: string,
  error: unknown,
  data: Record<string, string | number | boolean | null | undefined> = {},
): void {
  const message = error instanceof Error ? error.message : String(error);
  logger.error(event, { ...data, errorMessage: message });
}
