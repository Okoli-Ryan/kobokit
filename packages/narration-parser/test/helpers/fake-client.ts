import { vi } from 'vitest';
import type { LlmClient, LlmReply, LlmRequest } from '../../src';

export type FakeClient = LlmClient & {
  complete: ReturnType<typeof vi.fn<(r: LlmRequest) => Promise<LlmReply>>>;
};

/** The ids the prompt asked about, read back out of the delimited JSON. */
export function idsIn(request: LlmRequest): number[] {
  const body = request.user.replace('<untrusted_data>\n', '').replace('\n</untrusted_data>', '');
  return (JSON.parse(body) as { id: number }[]).map((entry) => entry.id);
}

/** A model that answers every id with the same category and confidence. */
export function echoClient(category = 'transfer_out', confidence = 0.8): FakeClient {
  const complete = vi.fn<(r: LlmRequest) => Promise<LlmReply>>((request) =>
    Promise.resolve({
      kind: 'ok',
      content: {
        results: idsIn(request).map((id) => ({
          id,
          category,
          channel: 'unknown',
          direction: 'unknown',
          counterparty: 'FROM MODEL',
          reference: '9999999999',
          confidence,
        })),
      },
      usage: { inputTokens: 10, outputTokens: 5 },
    }),
  );
  return { complete };
}
