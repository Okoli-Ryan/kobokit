import { describe, expect, it } from 'vitest';
import { assertUniqueIds, defineRule, matchRules, type Rule } from '../src';

function rule(partial: Partial<Rule> & Pick<Rule, 'id' | 'pattern'>): Rule {
  return defineRule({
    category: 'other',
    channel: 'unknown',
    confidence: 0.8,
    examples: [{ narration: 'x' }],
    ...partial,
  });
}

describe('matchRules', () => {
  it('returns undefined when nothing matches', () => {
    expect(matchRules([rule({ id: 'a', pattern: /FOO/ })], 'BAR')).toBeUndefined();
  });

  it('prefers the higher confidence', () => {
    const rules = [
      rule({ id: 'weak', pattern: /LOAN/, confidence: 0.6 }),
      rule({ id: 'strong', pattern: /LOAN REPAYMENT/, confidence: 0.9 }),
    ];
    expect(matchRules(rules, 'LOAN REPAYMENT X')?.rule.id).toBe('strong');
  });

  it('breaks ties by registry order', () => {
    const rules = [rule({ id: 'first', pattern: /A/ }), rule({ id: 'second', pattern: /A/ })];
    expect(matchRules(rules, 'A')?.rule.id).toBe('first');
  });

  it('extracts named groups and trims them', () => {
    const r = rule({ id: 'g', pattern: /TO (?<counterparty>[A-Z ]+?) \/(?<reference>\d+)/ });
    const match = matchRules([r], 'TRANSFER TO ADA EZE /123');
    expect(match).toMatchObject({ counterparty: 'ADA EZE', reference: '123' });
  });

  it('skips a rule whose direction contradicts the context', () => {
    const salary = rule({ id: 's', pattern: /SALARY/, direction: 'credit' });
    expect(matchRules([salary], 'SALARY', { direction: 'debit' })).toBeUndefined();
    expect(matchRules([salary], 'SALARY', { direction: 'credit' })?.rule.id).toBe('s');
    expect(matchRules([salary], 'SALARY')?.rule.id).toBe('s');
  });
});

describe('defineRule', () => {
  it('rejects a confidence outside 0..1', () => {
    expect(() => rule({ id: 'x', pattern: /X/, confidence: 1.2 })).toThrow(RangeError);
  });

  it('rejects global and sticky patterns', () => {
    expect(() => rule({ id: 'x', pattern: /X/g })).toThrow(TypeError);
    expect(() => rule({ id: 'x', pattern: /X/y })).toThrow(TypeError);
  });

  it('requires an example', () => {
    expect(() => defineRule({ ...rule({ id: 'x', pattern: /X/ }), examples: [] })).toThrow(
      RangeError,
    );
  });
});

describe('assertUniqueIds', () => {
  it('throws on a duplicate id', () => {
    const dup = [rule({ id: 'a', pattern: /A/ }), rule({ id: 'a', pattern: /B/ })];
    expect(() => assertUniqueIds(dup)).toThrow('Duplicate rule id: a');
  });
});
