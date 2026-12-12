import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { bps, formatBps, kobo, ratioBps } from '../src';

const k = kobo;

describe('ratioBps', () => {
  it.each([
    [1, 3, 3333],
    [2, 3, 6667],
    [0, 500, 0],
    [500, 500, 10_000],
    [750, 500, 15_000],
    [-250, 1000, -2500],
    [1, 20_000, 1], // 0.005% rounds to 0.01%
  ])('%d of %d = %d bp', (part, whole, expected) => {
    expect(ratioBps(k(part), k(whole))).toBe(expected);
  });

  it('is undefined when the whole is zero or negative', () => {
    expect(ratioBps(k(100), k(0))).toBeUndefined();
    expect(ratioBps(k(100), k(-5))).toBeUndefined();
  });

  it('stays between 0 and 10,000 when the part is within the whole (property)', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 1_000_000_000 }),
        fc.double({ min: 0, max: 1, noNaN: true }),
        (whole, share) => {
          const part = Math.floor(whole * share);
          const ratio = ratioBps(k(part), k(whole));
          expect(ratio).toBeGreaterThanOrEqual(0);
          expect(ratio).toBeLessThanOrEqual(10_000);
        },
      ),
    );
  });
});

describe('formatBps', () => {
  it.each([
    [3333, '33.33%'],
    [5, '0.05%'],
    [0, '0.00%'],
    [10_000, '100.00%'],
    [-1250, '-12.50%'],
    [15_000, '150.00%'],
  ])('%d -> %s', (value, text) => {
    expect(formatBps(bps(value))).toBe(text);
  });

  it('refuses a fractional basis point', () => {
    expect(() => bps(0.5)).toThrow(RangeError);
  });
});
