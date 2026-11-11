// Dev-only adapter: turns the OpenAI SDK into the package's LlmClient. The published package
// does not ship or depend on it (see docs/ADAPTERS.md); the eval and fixture scripts use it.
import OpenAI from 'openai';
import { zodResponseFormat } from 'openai/helpers/zod';
import process from 'node:process';

export function createOpenAiClient(env = process.env) {
  const apiKey = env.OPENAI_API_KEY;
  // No default model on purpose: the model is a deliberate choice, and it sets the cost.
  const model = env.OPENAI_MODEL;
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
      // Hand back raw JSON; the package validates it, so "invalid" is reported as invalid.
      return { kind: 'ok', content: parseJson(message?.content), ...(usage && { usage }) };
    },
  };
}

function parseJson(text) {
  try {
    return JSON.parse(text ?? '');
  } catch {
    return text;
  }
}
