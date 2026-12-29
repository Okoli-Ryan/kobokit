import { defineRule } from './rule';

// TODO: verify against real redacted narrations; these patterns come from generic vocabulary.
export const posRules = [
  defineRule({
    id: 'pos.slash',
    category: 'pos',
    channel: 'pos',
    pattern: /^POS\/(?<counterparty>[^/]+)\/\d+(?:\/(?<reference>\d+))?/,
    confidence: 0.95,
    direction: 'debit',
    examples: [
      {
        narration: 'POS/PALM MART/12345678/1234567890',
        expect: { counterparty: 'PALM MART', reference: '1234567890' },
      },
    ],
    nonExamples: ['POS PURCHASE PALM MART TERM 12345678'],
  }),
  defineRule({
    id: 'pos.purchase',
    category: 'pos',
    channel: 'pos',
    pattern: /^POS (?:PURCHASE|PAYMENT) (?<counterparty>.+?)(?: TERM \d+)?$/,
    confidence: 0.95,
    direction: 'debit',
    examples: [
      {
        narration: 'POS PURCHASE PALM MART TERM 12345678',
        expect: { counterparty: 'PALM MART' },
      },
      { narration: 'pos payment sunrise pharmacy', expect: { counterparty: 'SUNRISE PHARMACY' } },
    ],
    nonExamples: ['ATM WDL 12345678'],
  }),
  defineRule({
    id: 'pos.web',
    category: 'pos',
    channel: 'web',
    pattern: /^WEB (?:PURCHASE|PAYMENT) (?<counterparty>.+?)(?: (?<reference>\d{6,}))?$/,
    confidence: 0.9,
    direction: 'debit',
    examples: [
      {
        narration: 'WEB PURCHASE PALM MART 1234567890',
        expect: { counterparty: 'PALM MART', reference: '1234567890' },
      },
    ],
    nonExamples: ['POS PURCHASE PALM MART TERM 12345678'],
  }),
  defineRule({
    id: 'pos.card_payment',
    category: 'pos',
    channel: 'unknown',
    pattern: /^CARD PAYMENT (?<counterparty>.+?)(?: [A-Z]+ NG)?$/,
    confidence: 0.9,
    direction: 'debit',
    examples: [
      { narration: 'CARD PAYMENT PALM MART LAGOS NG', expect: { counterparty: 'PALM MART' } },
    ],
    nonExamples: ['SALARY JANUARY ACME LTD'],
  }),
  defineRule({
    id: 'pos.generic',
    category: 'pos',
    channel: 'pos',
    pattern: /\bPOS\b/,
    confidence: 0.8,
    direction: 'debit',
    examples: [{ narration: 'PURCHASE VIA POS 12345678' }],
    nonExamples: ['POSITION FEE', 'ATM WDL 12345678'],
  }),
];
