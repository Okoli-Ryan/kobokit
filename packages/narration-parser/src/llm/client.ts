import type { ZodType } from 'zod';

/**
 * The only thing this package knows about a model provider. Implement it with the OpenAI SDK,
 * LangChain, or anything else; see docs/ADAPTERS.md. The package ships no provider SDK, so
 * installs stay small and rules-only users pull in nothing extra.
 */
export interface LlmClient {
  complete(request: LlmRequest): Promise<LlmReply>;
}

export interface LlmRequest {
  system: string;
  user: string;
  /** For adapters that take a Zod schema, e.g. the OpenAI SDK's `zodResponseFormat`. */
  schema: ZodType;
  /** The same schema as plain JSON Schema, for adapters that do not use Zod. */
  jsonSchema: Record<string, unknown>;
  /** Aborted when the call times out; honour it if your SDK supports cancellation. */
  signal: AbortSignal;
}

export interface LlmUsage {
  inputTokens: number;
  outputTokens: number;
}

export type LlmReply =
  /** `content` is the parsed JSON the model returned. We validate it; never trust it. */
  | { kind: 'ok'; content: unknown; usage?: LlmUsage }
  /** The model declined to answer (a safety refusal), which is not an error. */
  | { kind: 'refusal'; message: string };
