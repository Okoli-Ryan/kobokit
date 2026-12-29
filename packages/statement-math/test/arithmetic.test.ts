import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  add,
  average,
  divideRounded,
  kobo,
  negate,
  parseNaira,
  percentOf,
  scale,
  subtract,
  sum,
} from '../src';

const k = kobo;

describe('add, subtract, negate, sum', () => {
  it('are exact where floats are not', () => {
    expect(0.1 + 0.2).not.toBe(0.3);
    expect(add(k(10), k(20))).toBe(30);
    expect(sum([k(10), k(20), k(30)])).toBe(60);
    expect(subtract(k(10), k(25))).toBe(-15);
  });

  it('negate never produces -0', () => {
    expect(Object.is(negate(k(0)), 0)).toBe(true);
    expect(Object.is(parseNaira('-0.00'), 0)).toBe(true);
    expect(negate(k(5))).toBe(-5);
  });

  it('sums nothing to zero', () => {
    expect(sum([])).toBe(0);
  });

  it('throws on overflow instead of drifting', () => {
    expect(() => add(k(Number.MAX_SAFE_INTEGER), k(1))).toThrow(RangeError);
    expect(() => sum([k(Number.MAX_SAFE_INTEGER), k(1)])).toThrow(RangeError);
  });
});

describe('divideRounded (half away from zero)', () => {
  it.each([
    [5n, 2n, 3n],
    [-5n, 2n, -3n],
    [5n, -2n, -3n],
    [-5n, -2n, 3n],
    [3n, 2n, 2n],
    [1n, 3n, 0n],
    [2n, 3n, 1n],
    [-2n, 3n, -1n],
    [6n, 3n, 2n],
    [0n, 7n, 0n],
  ])('%d / %d = %d', (n, d, expected) => {
    expect(divideRounded(n, d)).toBe(expected);
  });

  it('refuses to divide by zero', () => {
    expect(() => divideRounded(1n, 0n)).toThrow(RangeError);
  });
});

describe('scale and percentOf', () => {
  it.each([
    [5, 1, 2, 3],
    [-5, 1, 2, -3],
    [100, 1, 3, 33],
    [100, 2, 3, 67],
    [1_000_000, 1050, 10_000, 105_000],
  ])('scale(%d, %d, %d) = %d', (amount, n, d, expected) => {
    expect(scale(k(amount), n, d)).toBe(expected);
  });

  it('takes a percentage in basis points', () => {
    expect(percentOf(k(1_000_000), 1050)).toBe(105_000); // 10.50% of 10,000.00
    expect(percentOf(k(999), 5000)).toBe(500); // 49.95 -> 50: half away from zero
  });

  it('rounds once, at the end, even for a huge amount', () => {
    const amount = k(Number.MAX_SAFE_INTEGER - 1);
    expect(scale(amount, 1_000_000, 1_000_000)).toBe(amount);
  });

  it('rejects fractional factors and a zero denominator', () => {
    expect(() => scale(k(100), 0.5, 1)).toThrow(RangeError);
    expect(() => scale(k(100), 1, 0)).toThrow(RangeError);
  });

  it('is within half a kobo of the exact answer (property)', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: -1_000_000_000, max: 1_000_000_000 }),
        fc.integer({ min: -10_000, max: 10_000 }),
        fc.integer({ min: 1, max: 10_000 }),
        (amount, n, d) => {
          const result = BigInt(scale(k(amount), n, d));
          const twiceError = 2n * (result * BigInt(d) - BigInt(amount) * BigInt(n));
          expect(twiceError < 0n ? -twiceError : twiceError).toBeLessThanOrEqual(BigInt(d));
        },
      ),
    );
  });
});

describe('average', () => {
  it('rounds the mean once', () => {
    expect(average([k(1), k(2)])).toBe(2); // 1.5 -> 2
    expect(average([k(100), k(200), k(300)])).toBe(200);
  });

  it('is undefined for no values', () => {
    expect(average([])).toBeUndefined();
  });
});
