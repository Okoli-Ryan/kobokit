# Writing an `LlmClient` adapter

`@kobokit/narration-parser` ships no model SDK. You give it an `LlmClient`: one method that sends the prompt and returns the parsed reply.

```ts
interface LlmClient {
  complete(request: LlmRequest): Promise<LlmReply>;
}

interface LlmRequest {
  system: string;
  user: string;
  schema: ZodType; // for SDKs that take Zod
  jsonSchema: Record<string, unknown>; // the same schema as plain JSON Schema
  signal: AbortSignal; // aborted on timeout
}

type LlmReply =
  | { kind: 'ok'; content: unknown; usage?: { inputTokens: number; outputTokens: number } }
  | { kind: 'refusal'; message: string };
```

Rules for an adapter:

1. Return the model's JSON as `content` (parsed, or the raw text if it did not parse). The package validates it; do not pretend it is already safe.
2. Return `{ kind: 'refusal' }` when the model refuses. Do not throw for a refusal.
3. Pass `signal` to the SDK if it supports cancellation. The package also enforces the timeout itself, so an adapter that ignores it cannot hang a run.
4. Take the model name from your own configuration. There is deliberately no default.

## OpenAI (used by this repo's eval and fixture scripts)

This is `scripts/openai-client.mjs`. It uses the SDK's `zodResponseFormat` for structured output. The `openai` package accepts Zod 3.25 or Zod 4 at the time of writing (openai 7.55).

```ts
import OpenAI from 'openai';
import { zodResponseFormat } from 'openai/helpers/zod';
import type { LlmClient } from '@kobokit/narration-parser';

export function createOpenAiClient(): LlmClient {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL; // no default on purpose
  if (!apiKey) throw new Error('OPENAI_API_KEY is not set');
  if (!model) throw new Error('OPENAI_MODEL is not set');
  const openai = new OpenAI({ apiKey });

  return {
    async complete(request) {
      const completion = await openai.chat.completions.create(
        {
          model,
          messages: [
            { role: 'system', content: request.system },
            { role: 'user', content: request.user },
          ],
          response_format: zodResponseFormat(request.schema, 'narration_batch'),
        },
        { signal: request.signal },
      );
      const message = completion.choices[0]?.message;
      if (message?.refusal) return { kind: 'refusal', message: message.refusal };
      const usage = completion.usage && {
        inputTokens: completion.usage.prompt_tokens,
        outputTokens: completion.usage.completion_tokens,
      };
      let content: unknown = message?.content;
      try {
        content = JSON.parse(message?.content ?? '');
      } catch {
        // leave the raw text: validation will report it as invalid output
      }
      return { kind: 'ok', content, ...(usage && { usage }) };
    },
  };
}
```

## LangChain (untested sketch)

Not run in this repository. It shows the shape: any LangChain chat model can sit behind the interface by using its structured-output support with `request.jsonSchema`. Check the LangChain version you use for the exact method names and options.

```ts
import type { LlmClient } from '@kobokit/narration-parser';

// `model` is any LangChain chat model that supports `withStructuredOutput`.
export function createLangChainClient(model: {
  withStructuredOutput(schema: Record<string, unknown>): {
    invoke(messages: unknown, options?: { signal?: AbortSignal }): Promise<unknown>;
  };
}): LlmClient {
  return {
    async complete(request) {
      const structured = model.withStructuredOutput(request.jsonSchema);
      const content = await structured.invoke(
        [
          ['system', request.system],
          ['human', request.user],
        ],
        { signal: request.signal },
      );
      return { kind: 'ok', content };
    },
  };
}
```

LangChain does not report refusals or token usage the same way for every provider, so a real adapter should map those if you need them (usage feeds the eval's cost estimate).

## Testing your adapter

Use the replay approach in `test/helpers/replay-client.ts`: record real replies once, replay them in CI, and re-record when the prompt changes.
