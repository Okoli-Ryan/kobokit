import { kobo, type Kobo } from './kobo';

function assertWeights(weights: readonly number[]): void {
  if (weights.length === 0) throw new RangeError('allocate needs at least one weight');
  if (!weights.every((weight) => Number.isSafeInteger(weight) && weight >= 0)) {
    throw new RangeError('Weights must be non-negative whole numbers');
  }
  if (weights.every((weight) => weight === 0))
    throw new RangeError('At least one weight must be above zero');
}

/** Each share rounded down, plus what was cut off, so the leftover kobo can be handed out fairly. */
function floorShares(absolute: bigint, weights: readonly number[]) {
  const totalWeight = weights.reduce((sum, weight) => sum + BigInt(weight), 0n);
  const exact = weights.map((weight) => absolute * BigInt(weight));
  return {
    shares: exact.map((value) => value / totalWeight),
    remainders: exact.map((value) => value % totalWeight),
  };
}

/** Indices ordered by largest remainder first; equal remainders keep their original order. */
function byLargestRemainder(remainders: readonly bigint[]): number[] {
  return remainders
    .map((remainder, index) => ({ remainder, index }))
    .sort((a, b) =>
      a.remainder === b.remainder ? a.index - b.index : a.remainder > b.remainder ? -1 : 1,
    )
    .map(({ index }) => index);
}

/**
 * Splits `total` in proportion to `weights` with no kobo lost or invented (largest remainder
 * method): the shares always add up to exactly `total`. A zero weight always gets zero.
 */
export function allocate(total: Kobo, weights: readonly number[]): Kobo[] {
  assertWeights(weights);
  const negative = total < 0;
  const absolute = BigInt(negative ? -total : total);
  const { shares, remainders } = floorShares(absolute, weights);
  const leftover = Number(absolute - shares.reduce((sum, share) => sum + share, 0n));
  for (const index of byLargestRemainder(remainders).slice(0, leftover)) {
    shares[index] = (shares[index] ?? 0n) + 1n;
  }
  return shares.map((share) => kobo(negative ? -Number(share) : Number(share)));
}

/** ₦100.00 in three parts is 33.34, 33.33, 33.33: the extra kobo goes to the first part. */
export function splitEvenly(total: Kobo, parts: number): Kobo[] {
  if (!Number.isSafeInteger(parts) || parts < 1)
    throw new RangeError('parts must be a whole number of at least 1');
  return allocate(
    total,
    Array.from({ length: parts }, () => 1),
  );
}
