import { divideRounded } from './arithmetic';
import type { Kobo } from './kobo';

/** A ratio as a whole number of hundredths of a percent: 10_000 bp is 100%, 2_500 bp is 25%. */
export type BasisPoints = number & { readonly __unit: 'bps' };

const BPS_PER_UNIT = 10_000;

export function bps(value: number): BasisPoints {
  if (!Number.isSafeInteger(value))
    throw new RangeError(`Basis points must be a safe integer, got ${value}`);
  return (value === 0 ? 0 : value) as BasisPoints;
}

/**
 * part / whole as basis points, rounded half away from zero. A ratio of money stays an integer,
 * so a lender's "repayments are X% of income" never passes through a float.
 * Returns undefined when `whole` is not above zero, because a share of nothing is not a number
 * (and "0%" would be a lie).
 */
export function ratioBps(part: Kobo, whole: Kobo): BasisPoints | undefined {
  if (whole <= 0) return undefined;
  return bps(Number(divideRounded(BigInt(part) * BigInt(BPS_PER_UNIT), BigInt(whole))));
}

/** 3333 -> "33.33%". Integer maths only. */
export function formatBps(value: BasisPoints): string {
  const sign = value < 0 ? '-' : '';
  const absolute = Math.abs(value);
  const whole = Math.floor(absolute / 100);
  return `${sign}${whole}.${String(absolute % 100).padStart(2, '0')}%`;
}
