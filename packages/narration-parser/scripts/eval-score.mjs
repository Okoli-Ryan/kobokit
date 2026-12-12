// Pure scoring and cost helpers for the eval. No I/O, so they are unit-tested.

/** About four characters per token for English-like text. A rough rule, labelled as such. */
export function approxTokens(text) {
  return Math.ceil(text.length / 4);
}

/** Prices are USD per million tokens and come from the environment; there is no default. */
export function estimateCostUsd(usage, prices) {
  const { inputPerMtok, outputPerMtok } = prices;
  if (!Number.isFinite(inputPerMtok) || !Number.isFinite(outputPerMtok)) return undefined;
  return (usage.inputTokens * inputPerMtok + usage.outputTokens * outputPerMtok) / 1_000_000;
}

export function readPrices(env) {
  return {
    inputPerMtok: Number.parseFloat(env.OPENAI_PRICE_INPUT_PER_MTOK ?? ''),
    outputPerMtok: Number.parseFloat(env.OPENAI_PRICE_OUTPUT_PER_MTOK ?? ''),
  };
}

function entryFor(map, category) {
  if (!map.has(category)) map.set(category, { support: 0, correct: 0, predicted: 0 });
  return map.get(category);
}

function recordConfusion(confusions, row) {
  const key = `${row.truth} -> ${row.predicted}`;
  const entry = confusions.get(key) ?? { key, count: 0, example: row.narration };
  entry.count += 1;
  confusions.set(key, entry);
}

/**
 * Per-category recall (of the real ones, how many we got) and precision (of what we called it,
 * how many were right). `rows` are { truth, predicted, narration }.
 */
export function score(rows) {
  const categories = new Map();
  const confusions = new Map();
  let correct = 0;
  for (const row of rows) {
    entryFor(categories, row.truth).support += 1;
    entryFor(categories, row.predicted).predicted += 1;
    if (row.truth === row.predicted) {
      entryFor(categories, row.truth).correct += 1;
      correct += 1;
    } else {
      recordConfusion(confusions, row);
    }
  }
  return {
    total: rows.length,
    correct,
    accuracy: rows.length === 0 ? 0 : correct / rows.length,
    categories: [...categories.entries()]
      .map(([category, e]) => ({
        category,
        support: e.support,
        recall: e.support === 0 ? undefined : e.correct / e.support,
        precision: e.predicted === 0 ? undefined : e.correct / e.predicted,
      }))
      .sort((a, b) => a.category.localeCompare(b.category)),
    confusions: [...confusions.values()].sort((a, b) => b.count - a.count),
  };
}
