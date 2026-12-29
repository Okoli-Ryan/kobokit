import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { allocate, kobo, naira, splitEvenly, sum } from '../src';

describe('allocate', () => {
  it.each([
    [10_000, [1, 1, 1], [3334, 3333, 3333]],
    [10_000, [1, 2], [3333, 6667]],
    [10_000, [0, 1], [0, 10_000]],
    [-10_000, [1, 1, 1], [-3334, -3333, -3333]],
    [1, [1, 1], [1, 0]],
    [0, [3, 5], [0, 0]],
    [100, [50], [100]],
  ])('allocate(%d, %j) = %j', (total, weights, expected) => {
    expect(allocate(kobo(total), weights)).toEqual(expected);
  });

  it('never returns -0', () => {
    for (const share of allocate(kobo(-1), [1, 1])) expect(Object.is(share, -0)).toBe(false);
  });

  it.each([
    ['no weights', []],
    ['all zero', [0, 0]],
    ['negative', [1, -1]],
    ['fractional', [0.5, 1]],
  ])('rejects %s', (_label, weights) => {
    expect(() => allocate(kobo(100), weights)).toThrow(RangeError);
  });

  it('always adds back up to the total, and a zero weight gets nothing (property)', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: -1_000_000_000, max: 1_000_000_000 }),
        fc.array(fc.integer({ min: 0, max: 1000 }), { minLength: 1, maxLength: 12 }),
        (total, weights) => {
          fc.pre(weights.some((weight) => weight > 0));
          const shares = allocate(kobo(total), weights);
          expect(sum(shares)).toBe(total);
          weights.forEach((weight, i) => {
            if (weight === 0) expect(shares[i]).toBe(0);
          });
        },
      ),
    );
  });

  it('keeps every share within one kobo of its exact proportion (property)', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 1_000_000_000 }),
        fc.array(fc.integer({ min: 1, max: 1000 }), { minLength: 1, maxLength: 12 }),
        (total, weights) => {
          const shares = allocate(kobo(total), weights);
          const totalWeight = weights.reduce((a, b) => a + b, 0);
          shares.forEach((share, i) => {
            const exact = (total * (weights[i] ?? 0)) / totalWeight;
            expect(Math.abs(share - exact)).toBeLessThan(1);
          });
        },
      ),
    );
  });
});

describe('splitEvenly', () => {
  it('splits 100 naira three ways without losing a kobo', () => {
    expect(splitEvenly(naira(100), 3)).toEqual([3334, 3333, 3333]);
  });

  it('rejects fewer than one part', () => {
    expect(() => splitEvenly(kobo(100), 0)).toThrow(RangeError);
    expect(() => splitEvenly(kobo(100), 1.5)).toThrow(RangeError);
  });
});
