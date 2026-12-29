import { describe, expect, it } from 'vitest';
import { createParser, parseNarration, type Merchant, type ParseContext } from '../src';

type Row = [string, ParseContext | undefined, Record<string, unknown>];

const rows: Row[] = [
  [
    'POS/PALM MART/12345678/1234567890',
    undefined,
    { category: 'pos', channel: 'pos', direction: 'debit', counterparty: 'PALM MART' },
  ],
  [
    'nip cr/some employer ltd/payroll january/1234567890',
    undefined,
    { category: 'salary', channel: 'nip', direction: 'credit', counterparty: 'SOME EMPLOYER LTD' },
  ],
  [
    'MOBILE TRF TO ADA EZE 1234567890',
    undefined,
    { category: 'transfer_out', channel: 'mobile_app', counterparty: 'ADA EZE' },
  ],
  ['TRANSFER', { direction: 'credit' }, { category: 'transfer_in', direction: 'credit' }],
  ['ATM WITHDRAWAL FEE 12345678', undefined, { category: 'bank_charge', channel: 'atm' }],
];

describe('parseNarration (rules only)', () => {
  it.each(rows)('%j', (narration, ctx, expected) => {
    const result = parseNarration(narration, ctx);
    expect(result).toMatchObject({ ...expected, source: 'rule' });
    expect(result.ruleId).toEqual(expect.any(String));
  });

  it('returns other with zero confidence when no rule matches', () => {
    expect(parseNarration('XQZ 123')).toEqual({
      channel: 'unknown',
      direction: 'unknown',
      category: 'other',
      confidence: 0,
      source: 'rule',
    });
  });

  it('keeps the context direction on an unmatched narration', () => {
    expect(parseNarration('XQZ', { direction: 'debit' }).direction).toBe('debit');
  });

  it('is deterministic and does not mutate the context', () => {
    const ctx = Object.freeze({ direction: 'debit' as const, amount: 5000 });
    const first = parseNarration('POS PURCHASE PALM MART TERM 12345678', ctx);
    expect(parseNarration('POS PURCHASE PALM MART TERM 12345678', ctx)).toEqual(first);
  });

  it('a salary narration on a debit is not a salary', () => {
    expect(
      parseNarration('SALARY JANUARY SOME EMPLOYER LTD', { direction: 'debit' }).category,
    ).not.toBe('salary');
  });
});

describe('createParser', () => {
  const bookie: Merchant = {
    name: 'ACME BET',
    kind: 'betting',
    aliases: ['ACME BET'],
    verified: false,
    note: 'test fixture, not a real brand',
  };
  const bank: Merchant = { ...bookie, name: 'TEST BANK', kind: 'bank', aliases: ['TEST BANK'] };

  it('uses the merchants you give it', () => {
    const narration = 'TRANSFER TO ACME BET /1234567890';
    expect(parseNarration(narration).category).toBe('transfer_out');
    const parser = createParser({ merchants: [bookie] });
    expect(parser.parseNarration(narration)).toMatchObject({
      category: 'betting',
      counterparty: 'ACME BET',
    });
  });

  it('reports a bank named in the narration', () => {
    const parser = createParser({ merchants: [bank] });
    expect(parser.parseNarration('TRANSFER TO ADA EZE TEST BANK /1234567890').bankName).toBe(
      'TEST BANK',
    );
  });

  it('can run with a custom rule set', () => {
    const parser = createParser({ rules: [] });
    expect(parser.parseNarration('POS PURCHASE PALM MART').category).toBe('other');
  });
});
