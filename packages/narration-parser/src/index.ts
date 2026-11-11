export { matchRules, type RuleMatch } from './engine';
export {
  createMerchantIndex,
  DEFAULT_MERCHANTS,
  MERCHANT_KINDS,
  parseMerchants,
  type Merchant,
  type MerchantIndex,
  type MerchantKind,
} from './merchants';
export { cacheKey, normalise } from './normalise';
export { createParser, parseNarration, type Parser, type ParserOptions } from './parse';
export { RULES } from './rules';
export { assertUniqueIds, defineRule, type Rule, type RuleExample } from './rules/rule';
export {
  CATEGORIES,
  CHANNELS,
  type Category,
  type Channel,
  type Direction,
  type ParseContext,
  type ParsedNarration,
} from './types';
