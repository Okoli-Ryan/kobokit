import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseNarrations, type BatchEvent, type Category, type ParseContext } from '../src';
import { createReplayClient, type Recording } from './helpers/replay-client';

interface Case {
  narration: string;
  ctx: ParseContext;
  /** Only for rule-handled lines: a model's answers are recorded, not hand-labelled. */
  expected?: Category;
  source: 'rule' | 'llm';
}

const load = <T>(name: string): T =>
  JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8')) as T;
const cases = load<Case[]>('narrations.json');
const recording = load<Recording>('recorded.json');

afterEach(() => vi.restoreAllMocks());

describe('recorded-fixture integration (no live API)', () => {
  it('classifies a mixed statement end to end from the recording', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const events: BatchEvent[] = [];
    const results = await parseNarrations(cases, {
      client: createReplayClient(recording),
      onBatch: (event) => events.push(event),
    });

    cases.forEach((c, i) => {
      if (c.source === 'rule') expect(results[i]?.category).toBe(c.expected);
    });
    expect(results.map((r) => r.source)).toEqual(cases.map((c) => c.source));
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('carries each recorded model answer through, capped and tagged as llm', async () => {
    const results = await parseNarrations(cases, { client: createReplayClient(recording) });
    const reply = recording.entries[0]?.reply;
    const recorded =
      reply?.kind === 'ok'
        ? (reply.content as { results: { id: number; category: string }[] }).results
        : [];
    const fromModel = results.filter((r) => r.source === 'llm');
    expect(fromModel).toHaveLength(recorded.length);
    fromModel.forEach((result, i) => {
      expect(result.category).toBe(recorded[i]?.category);
      expect(result.confidence).toBeLessThanOrEqual(0.85);
    });
  });

  it('makes one call for the whole batch, and only for the narrations the rules could not handle', async () => {
    const events: BatchEvent[] = [];
    await parseNarrations(cases, {
      client: createReplayClient(recording),
      onBatch: (event) => events.push(event),
    });
    const needingModel = cases.filter((c) => c.source === 'llm').length;
    expect(events).toHaveLength(1);
    expect(events[0]?.size).toBe(needingModel);
    expect(events[0]?.outcome.ok).toBe(true);
  });

  it('fails loudly when the recording no longer matches the request', async () => {
    const changed = [
      ...cases,
      { narration: 'A NEW UNSEEN NARRATION', ctx: {}, expected: 'other', source: 'llm' },
    ];
    const events: BatchEvent[] = [];
    const results = await parseNarrations(changed, {
      client: createReplayClient(recording),
      onBatch: (event) => events.push(event),
    });
    expect(events[0]?.outcome).toMatchObject({ ok: false, reason: 'error' });
    expect(results.every((r) => r.source === 'rule')).toBe(true);
  });
});
