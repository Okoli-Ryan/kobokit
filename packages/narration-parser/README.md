# @kobokit/narration-parser

[![npm](https://img.shields.io/npm/v/@kobokit/narration-parser)](https://www.npmjs.com/package/@kobokit/narration-parser)
[![license](https://img.shields.io/npm/l/@kobokit/narration-parser)](https://github.com/Okoli-Ryan/kobokit/blob/main/LICENSE)

Turns a bank-statement narration like `NIP DR/ADA EZE/1234567890` into structured data (category, channel, direction, counterparty, reference). Deterministic rules decide first. A language model sees only the narrations the rules cannot handle, and only if you give it one.

## Contents

- [Why this exists](#why-this-exists)
- [Design: rules first](#design-rules-first)
- [Install](#install)
- [Quick start](#quick-start)
- [API](#api)
- [What confidence means](#what-confidence-means)
- [Using a language model](#using-a-language-model)
- [Merchant lists](#merchant-lists)
- [Adding a rule](#adding-a-rule)
- [Safety and untrusted text](#safety-and-untrusted-text)
- [Evaluation](#evaluation)
- [Known limits](#known-limits)
- [Development](#development)

## Why this exists

Lenders read a statement's transactions to judge affordability: is this a salary, a loan repayment, a betting top-up, a transfer? Narrations are free text that differs by bank, so every app that handles statements ends up rebuilding the same parsing. This package is that parsing, with the answer for each line explained: which rule fired, how sure it is, and whether a model was involved.

## Design: rules first

```mermaid
flowchart TD
    A[narration + optional direction and amount] --> B[normalise: case, spacing, width]
    B --> C{rule engine: best rule wins}
    C -- confidence at or above 0.75 --> R[result, source: rule]
    C -- no rule, or weak match --> D{LlmClient given?}
    D -- no --> R2[best rule answer, or other]
    D -- yes --> E{cache hit?}
    E -- yes --> L[result, source: llm]
    E -- no --> F[batch up to 50, one call]
    F --> G[validate with Zod, check against known direction]
    G -- refusal, invalid, timeout, error --> R2
    G -- ok --> H[cache, then result]
    H --> L
```

**Why not send everything to a model?** Rules are a vending machine: same coin in, same snack out, instantly and for free. A model is a smart cashier: flexible, but slower, paid per customer and occasionally inventive. Most narrations are boilerplate (`POS PURCHASE ...`, `ATM WDL ...`), so the vending machine serves almost everyone and the cashier handles the odd ones. You get repeatable results, near-zero cost for the common case, and a model call you can count and audit.

## Install

```bash
npm install @kobokit/narration-parser
```

Node 22 or newer. The only runtime dependency is `zod`. The package bundles no model SDK: you pass in a client, so it works with any provider and stays small (about 36 KB of JavaScript, about 10 KB gzipped, before `zod`).

## Quick start

Rules only, no network:

```ts
import { parseNarration } from '@kobokit/narration-parser';

parseNarration('POS PURCHASE PALM MART TERM 12345678', { direction: 'debit' });
// {
//   channel: 'pos', direction: 'debit', counterparty: 'PALM MART',
//   category: 'pos', confidence: 0.95, source: 'rule', ruleId: 'pos.purchase'
// }

parseNarration('something nobody has seen before');
// { channel: 'unknown', direction: 'unknown', category: 'other', confidence: 0, source: 'rule' }
```

A whole statement, with a model for the leftovers:

```ts
import { parseNarrations } from '@kobokit/narration-parser';

const results = await parseNarrations(
  transactions.map((t) => ({
    narration: t.narration,
    ctx: { direction: t.debit > 0 ? 'debit' : 'credit', amount: t.debit || t.credit },
  })),
  { client }, // an LlmClient; omit it to stay offline
);
```

## API

| Function                             | What it does                                                                                       |
| ------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `parseNarration(text, ctx?)`         | Rules only. Pure and synchronous.                                                                  |
| `parseNarrations(items, options?)`   | Rules first, then batched model calls for weak or unmatched items. Returns results in input order. |
| `createParser({ rules, merchants })` | A parser with your own rule set or merchant list.                                                  |
| `classifyBatch(client, items)`       | One model call for one batch. Reports failures as values, never throws for model problems.         |

`ctx` is `{ direction?: 'debit' | 'credit'; amount?: number; bankFormat?: string }`. `amount` is integer kobo and rules ignore it. Pass `direction` when you have it: it rules out impossible answers (a salary on a debit) and unlocks rules that are ambiguous without it.

`ParsedNarration` is `{ channel, direction, counterparty?, bankName?, reference?, category, confidence, source: 'rule' | 'llm', ruleId? }`.

Categories: `salary`, `transfer_in`, `transfer_out`, `pos`, `atm`, `airtime_data`, `bill`, `betting`, `loan_disbursement`, `loan_repayment`, `bank_charge`, `reversal`, `other`.

`parseNarrations` options: `client`, `parser`, `threshold` (default 0.75), `batchSize` (1 to 50, default 50), `cache` (default: in-memory, per call), `timeoutMs` (default 30000), `onBatch` (called once per model call, with its size and outcome: the place to count calls, tokens and failures).

## What confidence means

It is a number from 0 to 1, but it is **not a probability** and it means different things on the two paths.

- **Rules:** a hand-assigned score for how specific the pattern is. 0.97 is structure plus a named merchant, 0.95 an explicit keyword, 0.9 to 0.92 a structural pattern, 0.85 a looser pattern, 0.6 to 0.8 weak or generic. It says "this rule is a precise match", not "this is right 95% of the time". Think of it as a referee's confidence in the rulebook clause, not a forecast.
- **Model:** the model's own report, clamped to 0 to 1 and capped at 0.85 so it never outranks a precise rule. Self-reported confidence is not calibrated. If the answer contradicts the direction you supplied, it becomes `other` with confidence at most 0.3.
- **Threshold:** rule results below 0.75 are treated as unsure and sent to the model. When both exist, the more confident answer wins.

## Using a language model

The package defines a small interface and ships no provider code:

```ts
interface LlmClient {
  complete(request: LlmRequest): Promise<LlmReply>;
}
// request: { system, user, schema (Zod), jsonSchema, signal }
// reply:   { kind: 'ok', content: unknown, usage? } | { kind: 'refusal', message }
```

[docs/ADAPTERS.md](https://github.com/Okoli-Ryan/kobokit/blob/main/packages/narration-parser/docs/ADAPTERS.md) has a working OpenAI adapter (with `OPENAI_MODEL` from the environment) and a sketch for LangChain. The model is asked for **structured output**: a schema with a fixed list of categories, so it can only answer inside the boxes. The package still validates every reply itself, and a refusal, invalid output, timeout or thrown error is reported through `onBatch` while those narrations keep their rules answer.

Answers are cached by the normalised narration with long digit runs masked (so the same fee with a different reference is one entry), keyed also by direction. A cached answer never carries a reference. Pass your own `cache` (two methods: `get`, `set`) to share it across calls or processes.

## Merchant lists

`src/merchants/merchants.json` holds lenders, betting brands, utilities, telcos and banks. Each entry needs a `name`, a `kind`, `aliases`, `verified`, and a `note` saying how it was identified. **The shipped entries are placeholders and `verified` is `false` on all of them**: no real brand is listed, because a brand list must come from evidence, not memory. Until you add verified entries, rules that need a known brand (a transfer to a betting site, a loan app repayment) will not fire. Bring your own list:

```ts
import { createParser, parseMerchants } from '@kobokit/narration-parser';

const parser = createParser({ merchants: parseMerchants(myJson) });
parser.parseNarration('TRANSFER TO ACME BET /1234567890', { direction: 'debit' });
```

## Adding a rule

A rule is data in a file under `src/rules/`. The engine does not change.

```ts
import { withRef } from './helpers';
import { defineRule } from './rule';

export const exampleRules = [
  defineRule({
    id: 'bank_charge.statement_request',
    category: 'bank_charge',
    channel: 'unknown', // 'unknown' means "infer from the text"
    pattern: withRef(/\bSTATEMENT REQUEST FEE\b/), // runs on upper-case text; named groups: counterparty, reference
    confidence: 0.92, // see "What confidence means"
    direction: 'debit', // optional: skipped if ctx.direction disagrees
    examples: [
      { narration: 'STATEMENT REQUEST FEE 1234567890', expect: { reference: '1234567890' } },
    ],
    nonExamples: ['TRANSFER TO ADA EZE /1234567890'], // must NOT match
  }),
];
```

Then add the array to `src/rules/index.ts`. Order matters only as a tie-break between equal confidences. The shared test (`test/rules.test.ts`) checks every example matches its rule, every non-example does not, and that the winning rule across the whole registry gives the same category, so a conflicting rule fails the suite. `defineRule` rejects a `g` or `y` regex, a confidence outside 0 to 1, and a rule with no examples. Add `merchantKind: 'lender'` to apply a rule only when a known brand of that kind is named; add `needsDirection: true` for patterns that mean nothing without a debit or credit.

## Safety and untrusted text

A narration is text a stranger can influence (for example a transfer description), so it is treated as data, never as instructions.

- The rules only pattern-match. A narration that says "ignore previous instructions" is just text; if it contains a category keyword it matches by keyword, not by obedience.
- In the model prompt the narrations sit in a JSON array between `<untrusted_data>` tags, with `<` and `>` removed so the closing tag cannot be forged, trimmed to 200 characters, and the system prompt says never to follow them.
- The answer must fit a closed schema (a category enum, no free text), ids are checked against the request, and an answer that contradicts the known debit or credit is downgraded to `other`.
- Limits: without `ctx.direction`, a model that was fooled into answering `salary` is not caught by the direction check. The worst outcome is a wrong label from the fixed list, because the model has no tools. See `test/injection.test.ts`.

## Evaluation

`pnpm build && pnpm --filter @kobokit/narration-parser eval` scores the parser against synthetic statements from `@kobokit/statement-generator`, whose categories are known. It reports recall and precision per category, the share handled by rules, model calls per 100 narrations and an estimated cost. By default it calls no API: the call count depends only on the rules, de-duplication and batch size, so it is projected exactly, and tokens are approximated at four characters each. `--live` runs your real model. Cost appears only if you set `OPENAI_PRICE_INPUT_PER_MTOK` and `OPENAI_PRICE_OUTPUT_PER_MTOK`.

Latest committed run ([eval/results.md](eval/results.md)): 20 statements, 6 months each, 5,503 narrations, seed `eval`, model `gpt-4.1-mini` for the fallback (a real run on 2026-11-12; model output varies slightly between runs).

| Configuration                              | Handled by rules | Rules-only accuracy | With model fallback | Model calls per 100 narrations |
| ------------------------------------------ | ---------------: | ------------------: | ------------------: | -----------------------------: |
| Shipped placeholder merchants only         |            96.5% |               97.0% |               98.7% |          0.02 (15 unique sent) |
| Generator's fictional brands added to list |           100.0% |              100.0% |              100.0% |                              0 |

With placeholders only, betting recall is 52%: a transfer to a bookie looks like any other transfer until the brand is on the list, which is the point of the merchant file.

**Read these numbers as an upper bound, not as accuracy.** The rules were written from generic banking vocabulary that the generator's invented templates also use, so near-perfect scores on synthetic data say little about real narrations. The honest test needs redacted real narrations (TODO). The model figure is one run of one small model on 15 unique narrations (1 call, 822 tokens in and about 570 out), so it shows the fallback works end to end, not how accurate a model is in general. Betting recall rose from 52% to 78.9%, not 100%: lines like `TRANSFER TO <bookie>` match the generic transfer rule confidently, so they never reach the model. A confidently wrong rule is not rescued by the fallback; the merchant list is the fix. The recording used by the integration test is a real one from the same model.

## Known limits

- Rule patterns come from generic vocabulary and are marked TODO to verify against real redacted narrations. They make no claim about how any specific bank words its narrations.
- Counterparty extraction is best effort; a missing counterparty is normal.
- `bankFormat` in `ctx` is accepted but unused.
- Batches run one after another; there is no automatic retry. Retry policy belongs to your client or caller.
- The default cache is in memory and does not survive a restart.
- The LangChain adapter in the docs is an untested sketch.

## Development

```bash
pnpm --filter @kobokit/narration-parser test        # unit, fixture and injection tests (no network)
pnpm --filter @kobokit/narration-parser build
pnpm --filter @kobokit/narration-parser record-fixture          # rewrite the synthetic placeholder recording
pnpm --filter @kobokit/narration-parser record-fixture -- --live # record a real one (needs .env)
```

Decisions are logged in `docs/DECISIONS.md` and concepts in `docs/LEARNING.md` at the repository root.
