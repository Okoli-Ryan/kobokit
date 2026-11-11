import { inferChannel } from './channel';
import { matchRules, type RuleMatch } from './engine';
import {
  createMerchantIndex,
  DEFAULT_MERCHANTS,
  type Merchant,
  type MerchantIndex,
} from './merchants';
import { normalise } from './normalise';
import { RULES } from './rules';
import type { Rule } from './rules/rule';
import type { ParseContext, ParsedNarration } from './types';

export interface ParserOptions {
  rules?: readonly Rule[];
  merchants?: readonly Merchant[];
}

export interface Parser {
  /** Pure and synchronous: no network, no clock, no randomness. */
  parseNarration(narration: string, ctx?: ParseContext): ParsedNarration;
}

function fromMatch(
  match: RuleMatch,
  text: string,
  ctx: ParseContext,
  index: MerchantIndex,
): ParsedNarration {
  const { rule } = match;
  const bankName = index.find(text, 'bank')?.name;
  return {
    channel: rule.channel === 'unknown' ? inferChannel(text) : rule.channel,
    direction: rule.direction ?? ctx.direction ?? 'unknown',
    ...(match.counterparty && { counterparty: match.counterparty }),
    ...(bankName && { bankName }),
    ...(match.reference && { reference: match.reference }),
    category: rule.category,
    confidence: rule.confidence,
    source: 'rule',
    ruleId: rule.id,
  };
}

/** No rule matched: an honest "other" with zero confidence, which is what sends it to the LLM. */
function unmatched(text: string, ctx: ParseContext): ParsedNarration {
  return {
    channel: inferChannel(text),
    direction: ctx.direction ?? 'unknown',
    category: 'other',
    confidence: 0,
    source: 'rule',
  };
}

export function createParser(options: ParserOptions = {}): Parser {
  const rules = options.rules ?? RULES;
  const index = createMerchantIndex(options.merchants ?? DEFAULT_MERCHANTS);
  return {
    parseNarration(narration, ctx = {}) {
      const text = normalise(narration);
      const match = matchRules(rules, text, ctx, index);
      return match ? fromMatch(match, text, ctx, index) : unmatched(text, ctx);
    },
  };
}

const defaultParser = createParser();

/** Rules only, with the shipped placeholder merchants. Use `createParser` to bring your own list. */
export function parseNarration(narration: string, ctx?: ParseContext): ParsedNarration {
  return defaultParser.parseNarration(narration, ctx);
}
