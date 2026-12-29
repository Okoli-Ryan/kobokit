import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { formatKobo, kobo, naira, parseNaira } from '../src';

describe('kobo', () => {
  it.each([0, 1, -1, 123456789, Number.MAX_SAFE_INTEGER])('accepts %d', (value) => {
    expect(kobo(value)).toBe(value);
  });

  it.each([0.5, 0.1 + 0.2, Number.NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])(
    'rejects %d',
    (value) => {
      expect(() => kobo(value)).toThrow(RangeError);
    },
  );

  it('converts naira to kobo', () => {
    expect(naira(12)).toBe(1200);
    expect(() => naira(0.5)).not.toThrow(); // 0.5 naira is 50 kobo: exact
    expect(() => naira(0.005)).toThrow(RangeError); // half a kobo does not exist
  });
});

describe('formatKobo', () => {
  it.each([
    [0, '0.00'],
    [5, '0.05'],
    [100, '1.00'],
    [123456789, '1,234,567.89'],
    [-105, '-1.05'],
  ])('%d -> %s', (amount, text) => {
    expect(formatKobo(kobo(amount))).toBe(text);
  });
});

describe('parseNaira', () => {
  it.each([
    ['0', 0],
    ['1', 100],
    ['1.5', 150],
    ['1.05', 105],
    ['1,234.50', 123450],
    ['1234.50', 123450],
    ['-1,234.50', -123450],
    ['  12.00 ', 1200],
    ['0.99', 99],
  ])('reads %j as %d kobo', (text, expected) => {
    expect(parseNaira(text)).toBe(expected);
  });

  it.each([
    '',
    'abc',
    '1.005',
    '12,34',
    '1,23',
    '₦100',
    'NGN 100',
    '1..5',
    '--5',
    '1e3',
    '.5',
    '5.',
  ])('rejects %j', (text) => {
    expect(() => parseNaira(text)).toThrow(SyntaxError);
  });

  it('rejects an amount too large to hold exactly', () => {
    expect(() => parseNaira('999999999999999999')).toThrow(RangeError);
  });

  it('round-trips with formatKobo for every safe amount', () => {
    fc.assert(
      fc.property(fc.integer({ min: -1_000_000_000_000, max: 1_000_000_000_000 }), (value) => {
        expect(parseNaira(formatKobo(kobo(value)))).toBe(value);
      }),
    );
  });
});
