import { createHash } from 'node:crypto';

export function deriveGenerationId(uid: string, requestId: string): string {
  const digest = createHash('sha256').update(`${uid}:${requestId}`).digest('hex').slice(0, 24);
  return `gen_${digest}`;
}

export function sanitizeSingleLine(input: string | null | undefined, maxLength: number): string | null {
  if (!input) return null;
  const cleaned = input.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return null;
  return cleaned.slice(0, maxLength);
}

export function sanitizeMultiLine(input: string, maxLength: number): string {
  return input
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, maxLength);
}

export function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function shouldEnforceAppCheck(): boolean {
  if (process.env.FUNCTIONS_EMULATOR === 'true') {
    return process.env.ENFORCE_APP_CHECK === 'true';
  }
  return process.env.ENFORCE_APP_CHECK !== 'false';
}
