import { withRef } from './helpers';
import { defineRule } from './rule';

const KEYWORDS = withRef(/\b(?:BILL PAYMENT|BILLS|UTILITY|SUBSCRIPTION|METER)\b/);

// TODO: verify against real redacted narrations; these patterns come from generic vocabulary.
export const billRules = [
  defineRule({
    id: 'bill.keyword_utility',
    category: 'bill',
    channel: 'unknown',
    pattern: KEYWORDS,
    confidence: 0.97,
    direction: 'debit',
    merchantKind: 'utility',
    examples: [
      {
        narration: 'BILL PAYMENT PLACEHOLDER UTILITY 1234567890',
        expect: { counterparty: 'PLACEHOLDER UTILITY', reference: '1234567890' },
      },
    ],
    nonExamples: ['BILL PAYMENT SOME COMPANY 1234567890'],
  }),
  defineRule({
    id: 'bill.keyword',
    category: 'bill',
    channel: 'unknown',
    pattern: KEYWORDS,
    confidence: 0.85,
    direction: 'debit',
    examples: [
      { narration: 'BILL PAYMENT SOME COMPANY 1234567890', expect: { reference: '1234567890' } },
      { narration: 'UTILITY SOME COMPANY METER 1234567890' },
      { narration: 'SUBSCRIPTION SOME COMPANY VIA WEB' },
      { narration: 'MOBILE APP BILLS/SOME COMPANY/1234567890' },
    ],
    nonExamples: ['TRANSFER TO ADA EZE /1234567890'],
  }),
  defineRule({
    id: 'bill.utility_name',
    category: 'bill',
    channel: 'unknown',
    pattern: /^/, // merchant-only rule: the known biller's name is the whole signal
    confidence: 0.8,
    direction: 'debit',
    merchantKind: 'utility',
    examples: [
      { narration: 'PLACEHOLDER UTILITY', expect: { counterparty: 'PLACEHOLDER UTILITY' } },
    ],
    nonExamples: ['SOME COMPANY'],
  }),
];
