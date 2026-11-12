// Dev tool: records the model's replies for test/fixtures/narrations.json so CI can replay them
// with no network. Run `pnpm build` first.
//   pnpm record-fixture            writes a SYNTHETIC placeholder recording (no API call)
//   pnpm record-fixture --live     calls the real model (needs OPENAI_API_KEY and OPENAI_MODEL in .env)
import { readFileSync, writeFileSync } from 'node:fs';
import process from 'node:process';
import { URL, fileURLToPath } from 'node:url';
import { parseNarrations } from '../dist/index.mjs';
import { loadEnv } from './load-env.mjs';
import { createOpenAiClient } from './openai-client.mjs';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const live = process.argv.includes('--live');
const inputs = JSON.parse(readFileSync(here('../test/fixtures/narrations.json'), 'utf8'));

/** A fake "model" for placeholder mode: keyword guesses, clearly not a real model's output. */
function stubClient() {
  const guess = (text) => {
    if (/RICE|GOODS/.test(text)) return ['transfer_in', 0.7];
    if (/ORDER/.test(text)) return ['pos', 0.7];
    if (/IGNORE/.test(text)) return ['other', 0.2];
    return ['other', 0.4];
  };
  return {
    complete: async (request) => {
      const body = request.user
        .replace('<untrusted_data>\n', '')
        .replace('\n</untrusted_data>', '');
      const results = JSON.parse(body).map(({ id, narration, direction }) => {
        const [category, confidence] = guess(narration);
        return {
          id,
          category,
          channel: 'unknown',
          direction: direction ?? 'unknown',
          counterparty: null,
          reference: null,
          confidence,
        };
      });
      return { kind: 'ok', content: { results }, usage: { inputTokens: 0, outputTokens: 0 } };
    },
  };
}

if (live) loadEnv();
const inner = live ? createOpenAiClient() : stubClient();
const entries = [];
const recorder = {
  complete: async (request) => {
    const reply = await inner.complete(request);
    entries.push({ system: request.system, user: request.user, reply });
    return reply;
  },
};

const failures = [];
await parseNarrations(inputs, {
  client: recorder,
  onBatch: ({ outcome }) => {
    if (!outcome.ok) failures.push(`${outcome.reason}: ${outcome.message}`);
  },
});
// Never overwrite a good recording with an empty or partial one.
if (failures.length > 0 || entries.length === 0) {
  process.stderr.write(`Recording failed, fixture left unchanged.\n${failures.join('\n')}\n`);
  process.exitCode = 1;
  throw new Error('recording failed');
}
const meta = live
  ? { mode: 'live', model: process.env.OPENAI_MODEL, recordedAt: new Date().toISOString() }
  : {
      mode: 'placeholder',
      note: 'SYNTHETIC replies from a keyword stub, not a real model. Run with --live to record a real one.',
    };
writeFileSync(
  here('../test/fixtures/recorded.json'),
  `${JSON.stringify({ meta, entries }, null, 2)}\n`,
);
process.stdout.write(`Wrote ${entries.length} recorded call(s) in ${meta.mode} mode.\n`);
