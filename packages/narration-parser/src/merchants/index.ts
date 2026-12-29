import { normalise } from '../normalise';
import data from './merchants.json';
import { parseMerchants, type Merchant, type MerchantKind } from './schema';

export interface MerchantIndex {
  /** Finds the merchant of `kind` named in already-normalised text; the longest alias wins. */
  find(text: string, kind: MerchantKind): Merchant | undefined;
}

interface Compiled {
  merchant: Merchant;
  patterns: { alias: string; regex: RegExp }[];
}

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Whole-word match, so alias "KITE" does not fire inside "KITEBET". */
function compile(merchant: Merchant): Compiled {
  const patterns = merchant.aliases.map((raw) => {
    const alias = normalise(raw);
    return { alias, regex: new RegExp(`(?<![A-Z0-9])${escapeRegex(alias)}(?![A-Z0-9])`) };
  });
  return { merchant, patterns };
}

/** Length of the longest alias found in the text, or 0. */
function longestHit(entry: Compiled, text: string): number {
  const hits = entry.patterns.filter(({ regex }) => regex.test(text));
  return Math.max(0, ...hits.map(({ alias }) => alias.length));
}

export function createMerchantIndex(merchants: readonly Merchant[]): MerchantIndex {
  const compiled = merchants.map(compile);
  return {
    find(text, kind) {
      let best: { merchant: Merchant; length: number } | undefined;
      for (const entry of compiled) {
        if (entry.merchant.kind !== kind) continue;
        const length = longestHit(entry, text);
        if (length > (best?.length ?? 0)) best = { merchant: entry.merchant, length };
      }
      return best?.merchant;
    },
  };
}

/** Validated at import time, so a malformed data file fails the first test, not a customer. */
export const DEFAULT_MERCHANTS: readonly Merchant[] = parseMerchants(data);
export { parseMerchants, MERCHANT_KINDS, type Merchant, type MerchantKind } from './schema';
