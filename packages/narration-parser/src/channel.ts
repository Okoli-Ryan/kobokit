import type { Channel } from './types';

/** Order matters: the first hint that matches wins, so the more specific one goes first. */
const HINTS: readonly (readonly [RegExp, Channel])[] = [
  [/^NIP\b/, 'nip'],
  [/\bUSSD\b/, 'ussd'],
  [/\bMOBILE\b/, 'mobile_app'],
  [/\bWEB\b/, 'web'],
  [/\bAGENT\b/, 'agent'],
  [/\bPOS\b/, 'pos'],
  [/\bATM\b/, 'atm'],
];

/** Used when a rule does not fix the channel itself. `text` must already be normalised. */
export function inferChannel(text: string): Channel {
  return HINTS.find(([pattern]) => pattern.test(text))?.[1] ?? 'unknown';
}
