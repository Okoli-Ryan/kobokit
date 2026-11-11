// Dev tool: scores the parser on synthetic statements with known categories.
// Run `pnpm build` first (the workspace generator and this package are used from dist).
//   pnpm eval                      projects LLM calls and cost without calling any API
//   pnpm eval --live               also runs the real model (OPENAI_API_KEY, OPENAI_MODEL in .env)
// Options: --statements 20  --months 6  --seed eval  --out report.md
import { BANKS, BUILT_IN_PERSONAS, generateStatement } from '@kobokit/statement-generator';
import { readFileSync, writeFileSync } from 'node:fs';
import process from 'node:process';
import { URL, fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import {
  createParser,
  DEFAULT_THRESHOLD,
  parseMerchants,
  parseNarrations,
} from '../dist/index.mjs';
import { formatRun } from './eval-report.mjs';
import { approxTokens, estimateCostUsd, readPrices, score } from './eval-score.mjs';
import { createOpenAiClient } from './openai-client.mjs';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const { values } = parseArgs({
  options: {
    statements: { type: 'string', default: '20' },
    months: { type: 'string', default: '6' },
    seed: { type: 'string', default: 'eval' },
    out: { type: 'string' },
    live: { type: 'boolean', default: false },
  },
});

/** Cycles personas fastest then banks, as the generator's batch command does, so every pair appears. */
function buildDataset() {
  const rows = [];
  const count = Number(values.statements);
  for (let i = 0; i < count; i += 1) {
    const persona = BUILT_IN_PERSONAS[i % BUILT_IN_PERSONAS.length].id;
    const bank = BANKS[Math.floor(i / BUILT_IN_PERSONAS.length) % BANKS.length].id;
    const { statement } = generateStatement({
      seed: `${values.seed}-${i}`,
      persona,
      bank,
      months: Number(values.months),
    });
    for (const tx of statement.transactions) {
      const direction = tx.debit > 0 ? 'debit' : 'credit';
      const amount = tx.debit > 0 ? tx.debit : tx.credit;
      rows.push({ narration: tx.narration, ctx: { direction, amount }, truth: tx.category });
    }
  }
  return rows;
}

/** A stand-in model for the projection: answers "other" cheaply, and reports approximate tokens. */
function dryClient() {
  return {
    complete: (request) => {
      const ids = JSON.parse(request.user.split('\n')[1]).map((entry) => entry.id);
      const results = ids.map((id) => ({
        id,
        category: 'other',
        channel: 'unknown',
        direction: 'unknown',
        counterparty: null,
        reference: null,
        confidence: 0.1,
      }));
      const reply = JSON.stringify({ results });
      const inputTokens = approxTokens(request.system + request.user);
      return Promise.resolve({
        kind: 'ok',
        content: { results },
        usage: { inputTokens, outputTokens: approxTokens(reply) },
      });
    },
  };
}

/** Counts LLM calls and tokens through the package's onBatch hook. */
function newStats() {
  const stats = { calls: 0, sent: 0, usage: { inputTokens: 0, outputTokens: 0 } };
  const onBatch = ({ size, outcome }) => {
    stats.calls += 1;
    stats.sent += size;
    stats.usage.inputTokens += outcome.usage?.inputTokens ?? 0;
    stats.usage.outputTokens += outcome.usage?.outputTokens ?? 0;
  };
  return { stats, onBatch };
}

function scoreResults(rows, results) {
  const scored = rows.map((r, i) => ({
    truth: r.truth,
    predicted: results[i].category,
    narration: r.narration,
  }));
  return score(scored);
}

async function runMode(title, rows, parser) {
  const inputs = rows.map(({ narration, ctx }) => ({ narration, ctx }));
  const base = await parseNarrations(inputs, { parser });
  const { stats, onBatch } = newStats();
  const client = values.live ? createOpenAiClient() : dryClient();
  const final = await parseNarrations(inputs, { parser, client, onBatch });
  return {
    title,
    total: rows.length,
    handledShare: base.filter((r) => r.confidence >= DEFAULT_THRESHOLD).length / rows.length,
    rulesScore: scoreResults(rows, base),
    withLlm: values.live ? scoreResults(rows, final) : undefined,
    calls: stats.calls,
    callsPer100: (stats.calls * 100) / rows.length,
    narrationsSent: stats.sent,
    usage: stats.usage,
    usageKind: values.live ? 'actual' : 'approximate, 4 characters per token',
    costUsd: estimateCostUsd(stats.usage, readPrices(process.env)),
  };
}

if (values.live) {
  try {
    process.loadEnvFile(here('../../../.env'));
  } catch {
    // no .env file: use the variables already set
  }
}
const rows = buildDataset();
const fictional = parseMerchants(
  JSON.parse(readFileSync(here('../eval/merchants.fictional.json'), 'utf8')),
);
const mode = values.live ? 'live model' : 'projection, no API called';
const reports = [
  await runMode(`Shipped placeholder merchants only (${mode})`, rows, createParser()),
  await runMode(
    `With the generator's fictional brands known (${mode})`,
    rows,
    createParser({ merchants: fictional }),
  ),
];
const text = `# Narration parser eval\n\nSeed "${values.seed}", ${values.statements} statements of ${values.months} months.\n\n${reports.map(formatRun).join('\n')}`;
if (values.out) writeFileSync(values.out, text);
process.stdout.write(`${text}\n`);
