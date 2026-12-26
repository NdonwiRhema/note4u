import { describe, expect, it } from 'vitest';
import { computeReservationBalances } from '../modules/wallet/reserveTokens';
import {
  deriveGenerationId,
  escapeXml,
  sanitizeMultiLine,
  sanitizeSingleLine,
} from '../shared/utils/ids';
import { getProductByInternalId } from '../config/products';

describe('wallet & security helpers', () => {
  it('computes token reservation balances accurately', () => {
    expect(computeReservationBalances(5, 1, 1)).toEqual({
      nextBalance: 4,
      nextReserved: 2,
    });
  });

  it('rejects insufficient token balance reservations', () => {
    expect(() => computeReservationBalances(0, 0, 1)).toThrow(/Insufficient tokens/i);
  });

  it('derives deterministic idempotent generation IDs scoped to user', () => {
    const id1 = deriveGenerationId('user-a', 'req-123');
    const id2 = deriveGenerationId('user-a', 'req-123');
    const id3 = deriveGenerationId('user-b', 'req-123');
    expect(id1).toBe(id2);
    expect(id1).not.toBe(id3);
    expect(id1.startsWith('gen_')).toBe(true);
  });

  it('sanitizes text and escapes XML special characters safely', () => {
    expect(sanitizeSingleLine('  Dear\nMaya\t ', 40)).toBe('Dear Maya');
    expect(sanitizeMultiLine('Line 1\r\n\r\n\r\n\r\nLine 2', 100)).toBe('Line 1\n\nLine 2');
    expect(escapeXml('<Maya & "Sam">\'')).toBe('&lt;Maya &amp; &quot;Sam&quot;&gt;&#39;');
  });

  it('resolves known internal products from server config', () => {
    expect(getProductByInternalId('tier_starter_50_pack')?.tokenGrantAmount).toBe(50);
    expect(getProductByInternalId('tier_creator_500_pack')?.tokenGrantAmount).toBe(500);
    expect(getProductByInternalId('tier_creator_monthly')).toBeUndefined();
    expect(getProductByInternalId('non_existent')).toBeUndefined();
  });
});
