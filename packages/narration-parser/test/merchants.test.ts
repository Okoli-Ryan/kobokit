import { describe, expect, it } from 'vitest';
import {
  createMerchantIndex,
  DEFAULT_MERCHANTS,
  defineRule,
  matchRules,
  parseMerchants,
  type Merchant,
} from '../src';

const lender = (name: string, aliases: string[]): Merchant => ({
  name,
  kind: 'lender',
  aliases,
  verified: false,
  note: 'test fixture, not a real brand',
});

describe('shipped merchant data', () => {
  it('validates and every entry explains how it was identified', () => {
    expect(DEFAULT_MERCHANTS.length).toBeGreaterThan(0);
    for (const entry of DEFAULT_MERCHANTS) expect(entry.note.length).toBeGreaterThanOrEqual(10);
  });

  it('contains only unverified placeholders until real brands are added', () => {
    for (const entry of DEFAULT_MERCHANTS) {
      expect(entry.verified).toBe(false);
      expect(entry.name).toContain('PLACEHOLDER');
    }
  });
});

describe('parseMerchants', () => {
  const valid = {
    name: 'A',
    kind: 'lender',
    aliases: ['A'],
    verified: false,
    note: 'long enough note',
  };

  it('accepts a valid file', () => {
    expect(parseMerchants({ merchants: [valid] })).toHaveLength(1);
  });

  it.each([
    ['missing note', { ...valid, note: undefined }],
    ['short note', { ...valid, note: 'x' }],
    ['no aliases', { ...valid, aliases: [] }],
    ['unknown kind', { ...valid, kind: 'casino' }],
  ])('rejects %s', (_label, entry) => {
    expect(() => parseMerchants({ merchants: [entry] })).toThrow();
  });
});

describe('createMerchantIndex', () => {
  const index = createMerchantIndex([
    lender('KITE', ['KITE']),
    lender('KITE CASH', ['KITE CASH']),
    lender('DOT', ['A.B']),
  ]);

  it('matches whole words only', () => {
    expect(index.find('REPAY KITEBET 12', 'lender')).toBeUndefined();
    expect(index.find('REPAY KITE 12', 'lender')?.name).toBe('KITE');
  });

  it('prefers the longest alias', () => {
    expect(index.find('REPAY KITE CASH 12', 'lender')?.name).toBe('KITE CASH');
  });

  it('filters by kind', () => {
    expect(index.find('REPAY KITE 12', 'betting')).toBeUndefined();
  });

  it('treats regex characters in an alias literally', () => {
    expect(index.find('PAY A.B NOW', 'lender')?.name).toBe('DOT');
    expect(index.find('PAY AXB NOW', 'lender')).toBeUndefined();
  });
});

describe('a rule gated by merchantKind', () => {
  const rule = defineRule({
    id: 'gated',
    category: 'loan_repayment',
    channel: 'unknown',
    pattern: /REPAYMENT/,
    confidence: 0.9,
    merchantKind: 'lender',
    examples: [{ narration: 'REPAYMENT KITE' }],
  });
  const index = createMerchantIndex([lender('KITE', ['KITE'])]);

  it('matches only when a merchant of that kind is named, and uses it as the counterparty', () => {
    expect(matchRules([rule], 'REPAYMENT KITE', {}, index)?.counterparty).toBe('KITE');
    expect(matchRules([rule], 'REPAYMENT SOMEONE', {}, index)).toBeUndefined();
    expect(matchRules([rule], 'REPAYMENT KITE')).toBeUndefined();
  });
});
