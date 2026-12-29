import { kobo, type Kobo } from './kobo';

/** Every result goes back through `kobo()`, so an overflow throws instead of drifting. */
export function add(a: Kobo, b: Kobo): Kobo {
  return kobo(a + b);
}

export function subtract(a: Kobo, b: Kobo): Kobo {
  return kobo(a - b);
}

export function negate(amount: Kobo): Kobo {
  return kobo(0 - amount);
}

export function sum(values: readonly Kobo[]): Kobo {
  return values.reduce((total, value) => add(total, value), kobo(0));
}

/**
 * Integer division that rounds half away from zero: 2.5 -> 3 and -2.5 -> -3.
 * This is the one rounding rule in the package, so every result can be predicted by hand.
 */
export function divideRounded(numerator: bigint, denominator: bigint): bigint {
  if (denominator === 0n) throw new RangeError('Division by zero');
  const quotient = numerator / denominator; // truncates toward zero
  const remainder = numerator % denominator;
  const twiceRemainder = (remainder < 0n ? -remainder : remainder) * 2n;
  const absoluteDenominator = denominator < 0n ? -denominator : denominator;
  if (twiceRemainder < absoluteDenominator) return quotient;
  const positive = numerator < 0n === denominator < 0n;
  return positive ? quotient + 1n : quotient - 1n;
}

/**
 * amount * numerator / denominator, rounded once at the end. The multiply happens in bigint, so
 * a large amount times a large numerator cannot lose precision before the division.
 */
export function scale(amount: Kobo, numerator: number, denominator: number): Kobo {
  if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator)) {
    throw new RangeError('scale needs whole-number numerator and denominator');
  }
  const exact = BigInt(amount) * BigInt(numerator);
  return kobo(Number(divideRounded(exact, BigInt(denominator))));
}

/** Basis points: 100 bp = 1%, so 1050 bp of an amount is 10.5% of it. */
export function percentOf(amount: Kobo, basisPoints: number): Kobo {
  return scale(amount, basisPoints, 10_000);
}

/** The mean, rounded once; undefined for no values rather than a made-up zero. */
export function average(values: readonly Kobo[]): Kobo | undefined {
  return values.length === 0 ? undefined : scale(sum(values), 1, values.length);
}
