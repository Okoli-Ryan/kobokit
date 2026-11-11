import { withRef } from './helpers';
import { defineRule } from './rule';

// TODO: verify against real redacted narrations; these patterns come from generic vocabulary.
export const reversalRules = [
  defineRule({
    id: 'reversal.explicit',
    category: 'reversal',
    channel: 'unknown',
    pattern: withRef(/(?:^|[^A-Z])(?:REVERSAL|REVERSED|REV)(?:[^A-Z]|$)/),
    confidence: 0.95,
    direction: 'credit',
    examples: [
      {
        narration: 'REVERSAL OF FAILED TRANSACTION 1234567890',
        expect: { reference: '1234567890' },
      },
      { narration: 'REV/1234567890/FAILED TRANSACTION', expect: { reference: '1234567890' } },
      { narration: 'Reversal 1234567890 transaction unsuccessful' },
    ],
    nonExamples: ['REVIEW FEE', 'TRANSFER TO ADA EZE /1234567890', 'REVENUE AGENCY PAYMENT'],
  }),
];
