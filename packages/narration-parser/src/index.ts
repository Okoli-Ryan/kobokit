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
export {
  classifyBatch,
  DEFAULT_TIMEOUT_MS,
  type BatchOutcome,
  type FailureReason,
} from './llm/classify';
export type { LlmClient, LlmReply, LlmRequest, LlmUsage } from './llm/client';
export { CONTRADICTION_CAP, LLM_CONFIDENCE_CAP } from './llm/guard';
export { buildUserPrompt, MAX_NARRATION_LENGTH, SYSTEM_PROMPT, type LlmItem } from './llm/prompt';
export { batchJsonSchema, batchResponseSchema, type BatchResponse } from './llm/schema';
export { createMemoryCache, type NarrationCache } from './cache';
export {
  DEFAULT_THRESHOLD,
  MAX_BATCH_SIZE,
  parseNarrations,
  type BatchEvent,
  type NarrationInput,
  type ParseManyOptions,
} from './parse-many';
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
