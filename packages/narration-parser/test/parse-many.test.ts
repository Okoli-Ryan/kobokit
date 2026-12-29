import { describe, expect, it, vi } from 'vitest';
import {
  createMemoryCache,
  parseNarration,
  parseNarrations,
  type BatchEvent,
  type LlmClient,
} from '../src';
import { echoClient, idsIn } from './helpers/fake-client';

const RULE_LINE = 'POS PURCHASE PALM MART TERM 12345678';
const unmatched = (n: number) => ({ narration: `XQZ UNKNOWN THING ${n}A` });

describe('parseNarrations without a client', () => {
  it('equals the rules-only answer and sends nothing anywhere', async () => {
    const inputs = [{ narration: RULE_LINE }, unmatched(1)];
    const results = await parseNarrations(inputs);
    expect(results).toEqual(inputs.map((i) => parseNarration(i.narration)));
  });
});

describe('parseNarrations with a client', () => {
  it('never calls the model for a narration a rule handled confidently', async () => {
    const client = echoClient();
    const results = await parseNarrations([{ narration: RULE_LINE }], { client });
    expect(client.complete).not.toHaveBeenCalled();
    expect(results[0]?.source).toBe('rule');
  });

  it('sends unmatched narrations and returns llm results in input order', async () => {
    const client = echoClient('betting', 0.8);
    const results = await parseNarrations([unmatched(1), { narration: RULE_LINE }, unmatched(2)], {
      client,
    });
    expect(client.complete).toHaveBeenCalledTimes(1);
    expect(results.map((r) => r.source)).toEqual(['llm', 'rule', 'llm']);
    expect(results[0]).toMatchObject({ category: 'betting', counterparty: 'FROM MODEL' });
  });

  it('batches at most 50 per call', async () => {
    const client = echoClient();
    const inputs = Array.from({ length: 120 }, (_v, n) => ({
      narration: `WORD${'A'.repeat(n + 1)}`,
    }));
    await parseNarrations(inputs, { client });
    const sizes = client.complete.mock.calls.map(([request]) => idsIn(request).length);
    expect(sizes).toEqual([50, 50, 20]);
  });

  it.each([
    [500, 50],
    [0, 1],
  ])('clamps batchSize %i to %i', async (requested, effective) => {
    const client = echoClient();
    const inputs = Array.from({ length: 3 }, (_v, n) => ({
      narration: `WORD${'A'.repeat(n + 1)}`,
    }));
    await parseNarrations(inputs, { client, batchSize: requested });
    const first = client.complete.mock.calls[0]?.[0];
    expect(first && idsIn(first).length).toBe(Math.min(effective, 3));
  });

  it('asks once for narrations that differ only in digits, and gives the duplicate no borrowed reference', async () => {
    const client = echoClient();
    const results = await parseNarrations(
      [{ narration: 'XQZ THING 11111111' }, { narration: 'xqz   thing 22222222' }],
      { client },
    );
    const request = client.complete.mock.calls[0]?.[0];
    expect(request && idsIn(request)).toHaveLength(1);
    expect(results[0]?.reference).toBe('9999999999');
    expect(results[1]?.reference).toBeUndefined();
    expect(results[1]?.category).toBe(results[0]?.category);
  });

  it('answers from the cache on a second call', async () => {
    const client = echoClient();
    const cache = createMemoryCache();
    await parseNarrations([unmatched(1)], { client, cache });
    const again = await parseNarrations([unmatched(1)], { client, cache });
    expect(client.complete).toHaveBeenCalledTimes(1);
    expect(again[0]?.source).toBe('llm');
  });

  it('keys the cache by direction', async () => {
    const client = echoClient();
    const cache = createMemoryCache();
    const narration = 'XQZ THING';
    await parseNarrations([{ narration, ctx: { direction: 'debit' } }], { client, cache });
    await parseNarrations([{ narration, ctx: { direction: 'credit' } }], { client, cache });
    expect(client.complete).toHaveBeenCalledTimes(2);
  });

  it('evicts the oldest entry when the cache is full', () => {
    const cache = createMemoryCache(1);
    const value = parseNarration('XQZ');
    cache.set('a', value);
    cache.set('b', value);
    expect(cache.get('a')).toBeUndefined();
    expect(cache.get('b')).toBeDefined();
  });

  it('falls back to the rules answer and reports a failed call', async () => {
    const client: LlmClient = {
      complete: () => Promise.resolve({ kind: 'refusal', message: 'no' }),
    };
    const events: BatchEvent[] = [];
    const results = await parseNarrations([unmatched(1)], {
      client,
      onBatch: (e) => events.push(e),
    });
    expect(results[0]).toEqual(parseNarration(unmatched(1).narration));
    expect(events).toEqual([{ size: 1, outcome: { ok: false, reason: 'refusal', message: 'no' } }]);
  });

  it('keeps going after a failed batch, so later batches still get answers', async () => {
    let calls = 0;
    const good = echoClient();
    const client: LlmClient = {
      complete: (request) =>
        calls++ === 0 ? Promise.reject(new Error('503')) : good.complete(request),
    };
    const inputs = Array.from({ length: 4 }, (_v, n) => ({
      narration: `WORD${'A'.repeat(n + 1)}`,
    }));
    const results = await parseNarrations(inputs, { client, batchSize: 2 });
    expect(results.map((r) => r.source)).toEqual(['rule', 'rule', 'llm', 'llm']);
  });

  it('keeps a decent rule match when the model is less confident', async () => {
    const client = echoClient('other', 0.2);
    const weak = { narration: 'SERVICE CHARGE' }; // weak rule, 0.7
    const [result] = await parseNarrations([weak], { client });
    expect(result).toMatchObject({ source: 'rule', category: 'bank_charge' });
  });

  it('sends weak rule matches to the model, and the threshold is adjustable', async () => {
    const strong = echoClient('bill', 0.85);
    const [viaModel] = await parseNarrations([{ narration: 'SERVICE CHARGE' }], { client: strong });
    expect(viaModel?.source).toBe('llm');
    const loose = echoClient();
    await parseNarrations([{ narration: 'SERVICE CHARGE' }], { client: loose, threshold: 0.5 });
    expect(loose.complete).not.toHaveBeenCalled();
  });

  it('passes a per-call timeout through', async () => {
    const client: LlmClient = { complete: vi.fn(() => new Promise<never>(() => undefined)) };
    const events: BatchEvent[] = [];
    await parseNarrations([unmatched(1)], {
      client,
      timeoutMs: 15,
      onBatch: (e) => events.push(e),
    });
    expect(events[0]?.outcome).toMatchObject({ ok: false, reason: 'timeout' });
  });
});
