import { describe, expect, it } from 'vitest';
import { formatRun } from '../scripts/eval-report.mjs';
import { approxTokens, estimateCostUsd, readPrices, score } from '../scripts/eval-score.mjs';

const row = (truth, predicted, narration = 'X') => ({ truth, predicted, narration });

describe('score', () => {
  const result = score([
    row('atm', 'atm'),
    row('atm', 'other', 'ATM THING'),
    row('pos', 'pos'),
    row('pos', 'atm', 'POS THING'),
  ]);

  it('computes overall accuracy', () => {
    expect(result).toMatchObject({ total: 4, correct: 2, accuracy: 0.5 });
  });

  it('computes recall and precision per category', () => {
    const atm = result.categories.find((c) => c.category === 'atm');
    expect(atm).toEqual({ category: 'atm', support: 2, recall: 0.5, precision: 0.5 });
    const other = result.categories.find((c) => c.category === 'other');
    expect(other).toEqual({ category: 'other', support: 0, recall: undefined, precision: 0 });
  });

  it('lists mistakes, most common first, with an example', () => {
    expect(result.confusions.map((c) => c.key)).toEqual(['atm -> other', 'pos -> atm']);
    expect(result.confusions[0]).toMatchObject({ count: 1, example: 'ATM THING' });
  });

  it('does not divide by zero on an empty set', () => {
    expect(score([]).accuracy).toBe(0);
  });
});

describe('cost', () => {
  it('multiplies tokens by the per-million prices', () => {
    const usage = { inputTokens: 2_000_000, outputTokens: 500_000 };
    expect(estimateCostUsd(usage, { inputPerMtok: 1, outputPerMtok: 4 })).toBe(4);
  });

  it('refuses to guess when prices are missing', () => {
    const usage = { inputTokens: 10, outputTokens: 10 };
    expect(estimateCostUsd(usage, readPrices({}))).toBeUndefined();
    expect(
      estimateCostUsd(usage, readPrices({ OPENAI_PRICE_INPUT_PER_MTOK: '1' })),
    ).toBeUndefined();
  });

  it('reads prices from the environment', () => {
    const env = { OPENAI_PRICE_INPUT_PER_MTOK: '0.5', OPENAI_PRICE_OUTPUT_PER_MTOK: '2' };
    expect(readPrices(env)).toEqual({ inputPerMtok: 0.5, outputPerMtok: 2 });
  });

  it('approximates tokens as one per four characters, rounding up', () => {
    expect(approxTokens('abcd')).toBe(1);
    expect(approxTokens('abcde')).toBe(2);
  });
});

describe('formatRun', () => {
  it('renders the headline numbers and says when cost is not estimated', () => {
    const rulesScore = score([row('atm', 'atm')]);
    const text = formatRun({
      title: 'Demo',
      total: 1,
      handledShare: 1,
      rulesScore,
      withLlm: undefined,
      calls: 2,
      callsPer100: 4,
      narrationsSent: 3,
      usage: { inputTokens: 10, outputTokens: 5 },
      usageKind: 'actual',
      costUsd: undefined,
    });
    expect(text).toContain('## Demo');
    expect(text).toContain('Handled by rules (confidence at or above the threshold): 100.0%');
    expect(text).toContain('LLM calls: 2 (4.00 per 100 narrations)');
    expect(text).toContain('not estimated');
  });
});
