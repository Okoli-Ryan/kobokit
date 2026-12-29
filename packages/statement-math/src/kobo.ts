/**
 * Money is an integer number of kobo (1 naira = 100 kobo). The brand makes the compiler reject a
 * bare `number` where kobo is expected, so a float cannot slip in by accident. The brand is the
 * same shape as the one in `@kobokit/statement-generator`, so values pass between the two.
 */
export type Kobo = number & { readonly __unit: 'kobo' };

export const KOBO_PER_NAIRA = 100;

/** The only way in: anything that is not a safe integer (NaN, 0.5, 2^53) is refused. */
export function kobo(value: number): Kobo {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`Kobo must be a safe integer, got ${value}`);
  }
  // -0 is a safe integer but prints as "-0" and fails Object.is(x, 0): fold it into plain 0.
  return (value === 0 ? 0 : value) as Kobo;
}

export function naira(wholeNaira: number): Kobo {
  return kobo(wholeNaira * KOBO_PER_NAIRA);
}

export const ZERO: Kobo = kobo(0);
