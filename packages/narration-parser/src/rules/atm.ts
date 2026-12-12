import { defineRule } from './rule';

// TODO: verify against real redacted narrations; these patterns come from generic vocabulary.
export const atmRules = [
  defineRule({
    id: 'atm.withdrawal',
    category: 'atm',
    channel: 'atm',
    pattern: /\bATM\b.*\b(?:WDL|WITHDRAWAL)\b|\b(?:WDL|WITHDRAWAL)\b.*\bATM\b/,
    confidence: 0.9,
    direction: 'debit',
    examples: [
      { narration: 'ATM WDL 12345678' },
      { narration: 'ATM CASH WITHDRAWAL TERM 12345678' },
      { narration: 'CASH WITHDRAWAL ATM/12345678/1234567890' },
    ],
    nonExamples: ['POS PURCHASE PALM MART TERM 12345678', 'CASH DEPOSIT'],
  }),
  defineRule({
    id: 'atm.generic',
    category: 'atm',
    channel: 'atm',
    pattern: /\bATM\b/,
    confidence: 0.65,
    direction: 'debit',
    examples: [{ narration: 'ATM 12345678' }],
    nonExamples: ['POS PURCHASE PALM MART TERM 12345678'],
  }),
];
