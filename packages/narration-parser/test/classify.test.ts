import { describe, expect, it, vi } from 'vitest';
import { classifyBatch, type LlmClient, type LlmItem, type LlmReply } from '../src';

const items: LlmItem[] = [
  { id: 0, narration: 'XQZ PAYMENT 1', ctx: {} },
  { id: 1, narration: 'ODD CREDIT 2', ctx: { direction: 'credit' } },
];

const answer = (id: number, overrides: Record<string, unknown> = {}) => ({
  id,
  category: 'transfer_in',
  channel: 'nip',
  direction: 'credit',
  counterparty: ' ADA EZE ',
  reference: null,
  confidence: 0.9,
  ...overrides,
});

function clientReturning(reply: LlmReply): LlmClient & { complete: ReturnType<typeof vi.fn> } {
  return { complete: vi.fn().mockResolvedValue(reply) };
}

describe('classifyBatch: valid output', () => {
  it('maps answers by id, caps confidence, trims text and keeps the usage', async () => {
    const usage = { inputTokens: 120, outputTokens: 40 };
    const client = clientReturning({
      kind: 'ok',
      content: { results: [answer(0), answer(1, { category: 'salary' })] },
      usage,
    });
    const outcome = await classifyBatch(client, items);
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.usage).toEqual(usage);
    expect(outcome.results.get(0)).toEqual({
      channel: 'nip',
      direction: 'credit',
      counterparty: 'ADA EZE',
      category: 'transfer_in',
      confidence: 0.85,
      source: 'llm',
    });
    expect(outcome.results.get(1)?.category).toBe('salary');
  });

  it('sends the schema, an abort signal and delimited data to the client', async () => {
    const client = clientReturning({ kind: 'ok', content: { results: [] } });
    await classifyBatch(client, items);
    const request = client.complete.mock.calls[0]?.[0];
    expect(request.user).toMatch(/^<untrusted_data>\n\[.*\]\n<\/untrusted_data>$/s);
    expect(request.jsonSchema).toMatchObject({ type: 'object' });
    expect(request.signal).toBeInstanceOf(AbortSignal);
  });

  it('ignores unknown and repeated ids, and leaves a skipped id absent', async () => {
    const client = clientReturning({
      kind: 'ok',
      content: { results: [answer(0), answer(0, { category: 'atm' }), answer(99)] },
    });
    const outcome = await classifyBatch(client, items);
    if (!outcome.ok) throw new Error('expected ok');
    expect([...outcome.results.keys()]).toEqual([0]);
    expect(outcome.results.get(0)?.category).toBe('transfer_in');
  });

  it('downgrades an answer that contradicts the known direction', async () => {
    const debit: LlmItem[] = [{ id: 0, narration: 'X', ctx: { direction: 'debit' } }];
    const client = clientReturning({
      kind: 'ok',
      content: { results: [answer(0, { category: 'salary', confidence: 0.99 })] },
    });
    const outcome = await classifyBatch(client, debit);
    if (!outcome.ok) throw new Error('expected ok');
    expect(outcome.results.get(0)).toMatchObject({ category: 'other', confidence: 0.3 });
    expect(outcome.results.get(0)?.direction).toBe('debit');
  });
});

describe('classifyBatch: failures', () => {
  it('reports a refusal', async () => {
    const outcome = await classifyBatch(clientReturning({ kind: 'refusal', message: 'no' }), items);
    expect(outcome).toEqual({ ok: false, reason: 'refusal', message: 'no' });
  });

  it.each([
    ['not an object', 'nonsense'],
    ['missing results', {}],
    ['unknown category', { results: [answer(0, { category: 'crypto' })] }],
    ['missing field', { results: [{ id: 0, category: 'atm' }] }],
  ])('reports invalid output: %s', async (_label, content) => {
    const outcome = await classifyBatch(clientReturning({ kind: 'ok', content }), items);
    expect(outcome).toMatchObject({ ok: false, reason: 'invalid' });
  });

  it('reports a timeout even when the client ignores the abort signal', async () => {
    const client: LlmClient = { complete: () => new Promise(() => undefined) };
    const outcome = await classifyBatch(client, items, 20);
    expect(outcome).toMatchObject({ ok: false, reason: 'timeout' });
  });

  it('aborts the signal on timeout', async () => {
    let signal: AbortSignal | undefined;
    const client: LlmClient = {
      complete: (request) => {
        signal = request.signal;
        return new Promise(() => undefined);
      },
    };
    await classifyBatch(client, items, 20);
    expect(signal?.aborted).toBe(true);
  });

  it('reports a thrown client error without throwing itself', async () => {
    const client: LlmClient = { complete: () => Promise.reject(new Error('503')) };
    expect(await classifyBatch(client, items)).toEqual({
      ok: false,
      reason: 'error',
      message: '503',
    });
  });
});
