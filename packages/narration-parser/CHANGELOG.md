# @kobokit/narration-parser

## 0.1.0

### Minor Changes

- 10fd32d: First real release: a rules-first parser for Nigerian-style bank narrations. `parseNarration` runs a registry of data-driven rules (each with examples) and returns category, channel, direction, counterparty and reference with a confidence and the rule that fired. `parseNarrations` sends only weak or unmatched narrations to a language model through a provider-neutral `LlmClient` (batches of up to 50, Zod-validated structured output, caching, refusal, invalid-output and timeout handling, narrations treated as untrusted data). No model SDK is bundled. Merchant lists ship as placeholders only.
