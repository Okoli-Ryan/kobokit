/** Case, spacing and Unicode width differ between banks, so matching works on one shape. */
export function normalise(narration: string): string {
  return narration.normalize('NFKC').toUpperCase().replace(/\s+/g, ' ').trim();
}

/**
 * Cache key: the normalised text with long digit runs masked. References, phone numbers and
 * terminal ids change on every line but never change the category, so masking lets
 * "ATM WDL 12345678" and "ATM WDL 87654321" share one cached answer.
 */
export function cacheKey(narration: string): string {
  return normalise(narration).replace(/\d{4,}/g, '#');
}
