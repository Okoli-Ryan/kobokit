import { defineRule } from './rule';

// TODO: verify against real redacted narrations; these patterns come from generic vocabulary.
export const bankChargeRules = [
  defineRule({
    id: 'bank_charge.atm_fee',
    category: 'bank_charge',
    channel: 'atm',
    pattern: /\bATM (?:WITHDRAWAL |WDL )?FEE\b/,
    confidence: 0.95,
    direction: 'debit',
    examples: [{ narration: 'ATM WITHDRAWAL FEE 12345678' }, { narration: 'atm fee' }],
    nonExamples: ['ATM WDL 12345678'],
  }),
  defineRule({
    id: 'bank_charge.transfer_fee',
    category: 'bank_charge',
    channel: 'unknown',
    pattern: /\b(?:TRANSFER FEE|TRF FEE|NIP CHARGE|NIP FEE)\b/,
    confidence: 0.92,
    direction: 'debit',
    examples: [{ narration: 'TRANSFER FEE /1234567890' }, { narration: 'NIP CHARGE 1234567890' }],
    nonExamples: ['TRANSFER TO ADA EZE /1234567890'],
  }),
  defineRule({
    id: 'bank_charge.account_fee',
    category: 'bank_charge',
    channel: 'unknown',
    pattern: /\b(?:ACCOUNT MAINTENANCE|MAINTENANCE FEE|SMS ALERT|STAMP DUTY)\b/,
    confidence: 0.92,
    direction: 'debit',
    examples: [
      { narration: 'ACCOUNT MAINTENANCE FEE' },
      { narration: 'SMS ALERT CHARGE JANUARY' },
      { narration: 'STAMP DUTY' },
    ],
    nonExamples: ['POS PURCHASE PALM MART TERM 12345678'],
  }),
  defineRule({
    id: 'bank_charge.generic',
    category: 'bank_charge',
    channel: 'unknown',
    pattern: /\b(?:CHARGES?|FEES?|LEVY)\b/,
    confidence: 0.7,
    direction: 'debit',
    examples: [{ narration: 'SERVICE CHARGE' }, { narration: 'CARD REPLACEMENT FEE' }],
    nonExamples: ['TRANSFER TO ADA EZE /1234567890'],
  }),
];
