// Turns eval numbers into a Markdown report. Pure: returns a string.

const pct = (value) => (value === undefined ? 'n/a' : `${(value * 100).toFixed(1)}%`);

function categoryTable(rules, withLlm) {
  const llmByCategory = new Map(withLlm?.categories.map((row) => [row.category, row]));
  const header = withLlm
    ? '| Category | Support | Recall (rules) | Precision (rules) | Recall (rules + LLM) |'
    : '| Category | Support | Recall (rules) | Precision (rules) |';
  const divider = withLlm ? '|---|---:|---:|---:|---:|' : '|---|---:|---:|---:|';
  const lines = rules.categories.map((row) => {
    const base = `| ${row.category} | ${row.support} | ${pct(row.recall)} | ${pct(row.precision)} |`;
    return withLlm ? `${base} ${pct(llmByCategory.get(row.category)?.recall)} |` : base;
  });
  return [header, divider, ...lines].join('\n');
}

function confusionList(confusions, limit = 5) {
  if (confusions.length === 0) return '_None._';
  return confusions
    .slice(0, limit)
    .map((c) => `- ${c.key}: ${c.count} (e.g. \`${c.example}\`)`)
    .join('\n');
}

function llmSection(run) {
  const { calls, narrationsSent, usage, usageKind, costUsd, withLlm } = run;
  const lines = [
    `- LLM calls: ${calls} (${run.callsPer100.toFixed(2)} per 100 narrations), ${narrationsSent} unique narrations sent`,
    `- Tokens (${usageKind}): ${usage.inputTokens} in, ${usage.outputTokens} out`,
    costUsd === undefined
      ? '- Estimated cost: not estimated (set OPENAI_PRICE_INPUT_PER_MTOK and OPENAI_PRICE_OUTPUT_PER_MTOK, USD per million tokens)'
      : `- Estimated cost: $${costUsd.toFixed(4)} (${usageKind} tokens at the prices you supplied)`,
  ];
  if (withLlm) lines.push(`- Accuracy with LLM fallback: ${pct(withLlm.accuracy)}`);
  return lines.join('\n');
}

export function formatRun(run) {
  const { title, total, rulesScore, handledShare, withLlm } = run;
  return [
    `## ${title}`,
    '',
    `- Narrations: ${total}`,
    `- Handled by rules (confidence at or above the threshold): ${pct(handledShare)}`,
    `- Rules-only accuracy (an unmatched narration counts as wrong): ${pct(rulesScore.accuracy)}`,
    llmSection(run),
    '',
    categoryTable(rulesScore, withLlm),
    '',
    'Most common mistakes (rules only):',
    confusionList(rulesScore.confusions),
    '',
  ].join('\n');
}
