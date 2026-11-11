import { cacheKey } from './normalise';
import type { ParseContext, ParsedNarration } from './types';

/** Swap in Redis or a file if you need results to outlive the process; the contract is two calls. */
export interface NarrationCache {
  get(key: string): ParsedNarration | undefined;
  set(key: string, value: ParsedNarration): void;
}

/**
 * Direction is part of the key because the same words can mean different things on a debit and a
 * credit (and the direction guard reads it). Amount is not: it changes too often to help.
 */
export function cacheKeyFor(narration: string, ctx: ParseContext): string {
  return `${ctx.direction ?? '-'}|${cacheKey(narration)}`;
}

/**
 * The key masks digits, so two narrations that share it can have different references. A
 * cached answer therefore never carries a reference; it would belong to someone else's line.
 */
export function forCache(result: ParsedNarration): ParsedNarration {
  const copy = { ...result };
  delete copy.reference;
  return copy;
}

/** First in, first out: simple, and enough to stop an unbounded map in a long-running process. */
export function createMemoryCache(maxEntries = 10_000): NarrationCache {
  const store = new Map<string, ParsedNarration>();
  return {
    get: (key) => store.get(key),
    set(key, value) {
      if (!store.has(key) && store.size >= maxEntries) {
        const oldest = store.keys().next();
        if (!oldest.done) store.delete(oldest.value);
      }
      store.set(key, value);
    },
  };
}
