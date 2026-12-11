import { kobo, KOBO_PER_NAIRA, type Kobo } from './kobo';

/** Optional minus, whole part with or without correct thousands commas, optional 1 or 2 decimals. */
const AMOUNT = /^(-?)(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?$/;

/**
 * Reads a statement amount such as "1,234.50" into kobo without ever making a float.
 * Strict on purpose: three decimals ("1.005"), stray commas ("12,34") and currency symbols throw
 * instead of being rounded or guessed, because a silent guess on money is worse than an error.
 */
export function parseNaira(text: string): Kobo {
  const match = AMOUNT.exec(text.trim());
  if (!match) throw new SyntaxError(`Not a valid naira amount: "${text}"`);
  const [, sign = '', whole = '0', fraction = ''] = match;
  const wholeKobo = Number(whole.replaceAll(',', '')) * KOBO_PER_NAIRA;
  const total = wholeKobo + Number(fraction.padEnd(2, '0'));
  return kobo(sign === '-' ? -total : total);
}
