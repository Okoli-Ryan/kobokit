import type { ParsedNarration } from '../types';
import type { LlmClient, LlmReply, LlmUsage } from './client';
import { toParsed } from './guard';
import { buildUserPrompt, SYSTEM_PROMPT, type LlmItem } from './prompt';
import { batchJsonSchema, batchResponseSchema } from './schema';

export const DEFAULT_TIMEOUT_MS = 30_000;

export type FailureReason = 'refusal' | 'invalid' | 'timeout' | 'error';

export type BatchOutcome =
  | {
      ok: true;
      /** Keyed by `LlmItem.id`. An id the model skipped is absent, so that item falls back. */
      results: Map<number, ParsedNarration>;
      usage?: LlmUsage;
    }
  | { ok: false; reason: FailureReason; message: string };

class TimeoutError extends Error {}

/** Races the call against a timer, so a client that ignores the abort signal still cannot hang us. */
async function callWithTimeout(
  client: LlmClient,
  items: readonly LlmItem[],
  timeoutMs: number,
): Promise<LlmReply> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new TimeoutError(`LLM call exceeded ${timeoutMs} ms`));
    }, timeoutMs);
  });
  const request = {
    system: SYSTEM_PROMPT,
    user: buildUserPrompt(items),
    schema: batchResponseSchema,
    jsonSchema: batchJsonSchema,
    signal: controller.signal,
  };
  try {
    return await Promise.race([client.complete(request), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

function fail(reason: FailureReason, error: unknown): BatchOutcome {
  return { ok: false, reason, message: error instanceof Error ? error.message : String(error) };
}

/** Keeps the first answer per requested id; unknown and repeated ids are ignored, not trusted. */
function collect(items: readonly LlmItem[], content: unknown): BatchOutcome {
  const parsed = batchResponseSchema.safeParse(content);
  if (!parsed.success) return fail('invalid', parsed.error);
  const byId = new Map(items.map((item) => [item.id, item]));
  const results = new Map<number, ParsedNarration>();
  for (const answer of parsed.data.results) {
    const item = byId.get(answer.id);
    if (item && !results.has(answer.id)) results.set(answer.id, toParsed(answer, item.ctx));
  }
  return { ok: true, results };
}

/** One LLM call for one batch. Never throws for model problems: it reports why it failed. */
export async function classifyBatch(
  client: LlmClient,
  items: readonly LlmItem[],
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
): Promise<BatchOutcome> {
  let reply: LlmReply;
  try {
    reply = await callWithTimeout(client, items, timeoutMs);
  } catch (error) {
    return fail(error instanceof TimeoutError ? 'timeout' : 'error', error);
  }
  if (reply.kind === 'refusal') return { ok: false, reason: 'refusal', message: reply.message };
  const outcome = collect(items, reply.content);
  return outcome.ok && reply.usage ? { ...outcome, usage: reply.usage } : outcome;
}
