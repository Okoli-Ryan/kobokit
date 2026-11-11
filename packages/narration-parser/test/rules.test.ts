import { describe, expect, it } from 'vitest';
import { createMerchantIndex, DEFAULT_MERCHANTS, matchRules, normalise, RULES } from '../src';

const merchants = createMerchantIndex(DEFAULT_MERCHANTS);

describe.each(RULES.map((rule) => [rule.id, rule] as const))('%s', (_id, rule) => {
  describe.each(rule.examples.map((example) => [example.narration, example] as const))(
    'example %j',
    (_text, example) => {
      const text = normalise(example.narration);

      it('matches this rule on its own, with the declared fields', () => {
        const match = matchRules([rule], text, example.ctx, merchants);
        expect(match?.rule.id).toBe(rule.id);
        if (example.expect?.counterparty) {
          expect(match?.counterparty).toBe(example.expect.counterparty);
        }
        if (example.expect?.reference) expect(match?.reference).toBe(example.expect.reference);
      });

      it('is categorised the same way when every rule competes', () => {
        const winner = matchRules(RULES, text, example.ctx, merchants);
        expect(winner?.rule.category).toBe(rule.category);
      });
    },
  );

  it.each(rule.nonExamples ?? [])('does not match %j', (narration) => {
    expect(matchRules([rule], normalise(narration), {}, merchants)).toBeUndefined();
  });
});

describe('registry', () => {
  it('has a rule for every category except other', () => {
    const categories = new Set(RULES.map((rule) => rule.category));
    for (const wanted of [
      'salary',
      'transfer_in',
      'transfer_out',
      'pos',
      'atm',
      'airtime_data',
      'bill',
      'betting',
      'loan_disbursement',
      'loan_repayment',
      'bank_charge',
      'reversal',
    ]) {
      expect(categories.has(wanted as never), wanted).toBe(true);
    }
  });

  it.each([
    ['ATM WITHDRAWAL FEE 12345678', 'bank_charge'],
    ['TRANSFER FEE /1234567890', 'bank_charge'],
    ['NIP DR/SOME COMPANY/REPAYMENT/1234567890', 'loan_repayment'],
    ['NIP CR/SOME COMPANY/DISBURSEMENT/1234567890', 'loan_disbursement'],
    ['NIP CR/SOME EMPLOYER LTD/PAYROLL JANUARY/1234567890', 'salary'],
    ['REVERSAL OF FAILED TRANSACTION 1234567890', 'reversal'],
  ])('resolves the overlap in %j to %s', (narration, category) => {
    expect(matchRules(RULES, normalise(narration), {}, merchants)?.rule.category).toBe(category);
  });
});
