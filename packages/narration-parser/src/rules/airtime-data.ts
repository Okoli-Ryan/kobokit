import { defineRule } from './rule';

const KEYWORDS = /\b(?:AIRTIME|DATA BUNDLE|DATA PLAN|VTU|RECHARGE)\b/;

// TODO: verify against real redacted narrations; these patterns come from generic vocabulary.
export const airtimeDataRules = [
  defineRule({
    id: 'airtime_data.telco',
    category: 'airtime_data',
    channel: 'unknown',
    pattern: KEYWORDS,
    confidence: 0.97,
    direction: 'debit',
    merchantKind: 'telco',
    examples: [
      {
        narration: 'AIRTIME PLACEHOLDER TELCO 07000000000',
        expect: { counterparty: 'PLACEHOLDER TELCO' },
      },
    ],
    nonExamples: ['AIRTIME 07000000000'],
  }),
  defineRule({
    id: 'airtime_data.keyword',
    category: 'airtime_data',
    channel: 'unknown',
    pattern: KEYWORDS,
    confidence: 0.92,
    direction: 'debit',
    examples: [
      { narration: 'AIRTIME SOME NETWORK 07000000000' },
      { narration: 'DATA BUNDLE 07000000000 VIA USSD' },
      { narration: 'VTU RECHARGE 07000000000' },
      { narration: 'MOBILE APP AIRTIME TOPUP 07000000000' },
    ],
    nonExamples: ['BETTING TOPUP SOME BOOKIE', 'TRANSFER TO ADA EZE /1234567890'],
  }),
];
