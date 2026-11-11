import { withRef } from './helpers';
import { defineRule } from './rule';

// TODO: verify against real redacted narrations; these patterns come from generic vocabulary.
export const bettingRules = [
  defineRule({
    id: 'betting.keyword',
    category: 'betting',
    channel: 'unknown',
    pattern: withRef(/\bBETTING\b/),
    confidence: 0.9,
    direction: 'debit',
    examples: [
      { narration: 'BETTING TOPUP SOME BOOKIE 1234567890', expect: { reference: '1234567890' } },
    ],
    nonExamples: ['TRANSFER TO ADA EZE /1234567890'],
  }),
  defineRule({
    id: 'betting.bookie_name',
    category: 'betting',
    channel: 'unknown',
    pattern: withRef(/^/), // merchant-only rule: a known bookie's name is the whole signal
    confidence: 0.92,
    direction: 'debit',
    merchantKind: 'betting',
    examples: [
      {
        narration: 'TRANSFER TO PLACEHOLDER BOOKIE /1234567890',
        expect: { counterparty: 'PLACEHOLDER BOOKIE', reference: '1234567890' },
      },
      { narration: 'PLACEHOLDERBET DEPOSIT VIA USSD' },
    ],
    nonExamples: ['TRANSFER TO ADA EZE /1234567890'],
  }),
  defineRule({
    id: 'betting.wallet_funding',
    category: 'betting',
    channel: 'unknown',
    // Weak on purpose: "wallet funding" is also what ordinary fintech wallets say.
    pattern: withRef(/\bWALLET (?:FUNDING|TOPUP)\b/),
    confidence: 0.6,
    direction: 'debit',
    examples: [{ narration: 'WALLET FUNDING SOME NAME 1234567890' }],
    nonExamples: ['TRANSFER TO ADA EZE /1234567890'],
  }),
];
