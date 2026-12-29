import type { LlmClient, LlmReply } from '../../src';

export interface Recording {
  meta: { mode: 'live' | 'placeholder'; model?: string; recordedAt?: string; note?: string };
  entries: { system: string; user: string; reply: LlmReply }[];
}

/**
 * Replays recorded replies and never touches the network. A request with no recording fails
 * loudly, which is the point: it means the prompt or inputs changed, so re-record.
 */
export function createReplayClient(recording: Recording): LlmClient {
  return {
    complete: (request) => {
      const hit = recording.entries.find(
        (entry) => entry.system === request.system && entry.user === request.user,
      );
      if (!hit) {
        return Promise.reject(
          new Error('No recorded reply for this request. Run `pnpm record-fixture` again.'),
        );
      }
      return Promise.resolve(hit.reply);
    },
  };
}
