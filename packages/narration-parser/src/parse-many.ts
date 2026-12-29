import { cacheKeyFor, createMemoryCache, forCache, type NarrationCache } from './cache';
import { classifyBatch, type BatchOutcome } from './llm/classify';
import type { LlmClient } from './llm/client';
import type { LlmItem } from './llm/prompt';
import { createParser, type Parser } from './parse';
import type { ParseContext, ParsedNarration } from './types';

export const MAX_BATCH_SIZE = 50;
/** Below this a rule result is too weak to trust and the narration goes to the model. */
export const DEFAULT_THRESHOLD = 0.75;

export interface NarrationInput {
  narration: string;
  ctx?: ParseContext;
}

export interface BatchEvent {
  /** How many narrations were in the call. */
  size: number;
  outcome: BatchOutcome;
}

export interface ParseManyOptions {
  /** Without a client nothing leaves the process: the result is the rules-only answer. */
  client?: LlmClient;
  /** Defaults to the shipped rules and placeholder merchants. */
  parser?: Parser;
  threshold?: number;
  /** Clamped to 1..50. */
  batchSize?: number;
  /** Defaults to a fresh in-memory cache per call; pass one to reuse answers across calls. */
  cache?: NarrationCache;
  timeoutMs?: number;
  /** Called once per LLM call: the place to count calls, tokens and failures. */
  onBatch?: (event: BatchEvent) => void;
}

/** One unique (direction, normalised narration) waiting for the model; `indexes` are its inputs. */
interface Pending {
  key: string;
  item: LlmItem;
  indexes: number[];
}

const defaultParser = createParser();

/** The more confident answer wins, so a weak model answer cannot replace a decent rule match. */
function pick(rule: ParsedNarration, llm: ParsedNarration): ParsedNarration {
  return llm.confidence > rule.confidence ? llm : rule;
}

function chunk<T>(items: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let start = 0; start < items.length; start += size)
    out.push(items.slice(start, start + size));
  return out;
}

interface Routing {
  base: readonly ParsedNarration[];
  threshold: number;
  cache: NarrationCache;
  results: ParsedNarration[];
}

/** Cache hits are filled in here; the rest are grouped by key so duplicates cost one slot. */
function route(
  inputs: readonly NarrationInput[],
  { base, threshold, cache, results }: Routing,
): Pending[] {
  const pending = new Map<string, Pending>();
  inputs.forEach((input, index) => {
    const rule = base[index];
    if (!rule || rule.confidence >= threshold) return;
    const key = cacheKeyFor(input.narration, input.ctx ?? {});
    const cached = cache.get(key);
    if (cached) {
      results[index] = pick(rule, cached);
      return;
    }
    const entry = pending.get(key);
    if (entry) entry.indexes.push(index);
    else {
      const item = { id: pending.size, narration: input.narration, ctx: input.ctx ?? {} };
      pending.set(key, { key, item, indexes: [index] });
    }
  });
  return [...pending.values()];
}

export async function parseNarrations(
  inputs: readonly NarrationInput[],
  options: ParseManyOptions = {},
): Promise<ParsedNarration[]> {
  const parser = options.parser ?? defaultParser;
  const base = inputs.map(({ narration, ctx }) => parser.parseNarration(narration, ctx));
  return options.client ? refine(inputs, base, options.client, options) : base;
}

/** The slow path: cache lookups, then batched model calls for whatever is still unsure. */
async function refine(
  inputs: readonly NarrationInput[],
  base: readonly ParsedNarration[],
  client: LlmClient,
  options: ParseManyOptions,
): Promise<ParsedNarration[]> {
  const cache = options.cache ?? createMemoryCache();
  const results = [...base];
  const pending = route(inputs, {
    base,
    threshold: options.threshold ?? DEFAULT_THRESHOLD,
    cache,
    results,
  });
  const size = Math.min(MAX_BATCH_SIZE, Math.max(1, options.batchSize ?? MAX_BATCH_SIZE));

  for (const group of chunk(pending, size)) {
    const outcome = await classifyBatch(
      client,
      group.map((p) => p.item),
      options.timeoutMs,
    );
    options.onBatch?.({ size: group.length, outcome });
    if (outcome.ok) applyAnswers(group, outcome.results, base, cache, results);
  }
  return results;
}

function applyAnswers(
  group: readonly Pending[],
  answers: ReadonlyMap<number, ParsedNarration>,
  base: readonly ParsedNarration[],
  cache: NarrationCache,
  results: ParsedNarration[],
): void {
  for (const { key, item, indexes } of group) {
    const answer = answers.get(item.id);
    if (!answer) continue;
    cache.set(key, forCache(answer));
    indexes.forEach((index, position) => {
      const rule = base[index];
      if (rule) results[index] = pick(rule, position === 0 ? answer : forCache(answer));
    });
  }
}
