import { describe, expect, it } from 'vitest';
import { cacheKey, normalise } from '../src';

describe('normalise', () => {
  it.each([
    ['  atm   wdl\t1234 ', 'ATM WDL 1234'],
    ['Pos/Palm Mart', 'POS/PALM MART'],
    ['ＡＴＭ', 'ATM'], // full-width letters fold to ASCII
    ['', ''],
  ])('%j -> %j', (input, expected) => {
    expect(normalise(input)).toBe(expected);
  });
});

describe('cacheKey', () => {
  it('masks long digit runs so volatile references share a key', () => {
    expect(cacheKey('ATM WDL 12345678')).toBe(cacheKey('atm  wdl 87654321'));
  });

  it('keeps short numbers, which can carry meaning', () => {
    expect(cacheKey('SALARY 2024')).toBe('SALARY #');
    expect(cacheKey('SPLIT 3 WAYS')).toBe('SPLIT 3 WAYS');
  });

  it('keeps different words apart', () => {
    expect(cacheKey('LOAN REPAYMENT 1111')).not.toBe(cacheKey('LOAN DISBURSEMENT 1111'));
  });
});
