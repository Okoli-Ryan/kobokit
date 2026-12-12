import { NAME, NAME_END, withRef } from './helpers';
import { defineRule } from './rule';

const ref = '1234567890';

// TODO: verify against real redacted narrations; these patterns come from generic vocabulary.
export const transferInRules = [
  defineRule({
    id: 'transfer_in.nip_cr',
    category: 'transfer_in',
    channel: 'nip',
    pattern: withRef(/^NIP CR\/(?<counterparty>[^/]+)/),
    confidence: 0.9,
    direction: 'credit',
    examples: [
      {
        narration: `NIP CR/ADA EZE/PAYMENT/${ref}`,
        expect: { counterparty: 'ADA EZE', reference: ref },
      },
    ],
    nonExamples: [`NIP DR/ADA EZE/${ref}`],
  }),
  defineRule({
    id: 'transfer_in.from',
    category: 'transfer_in',
    channel: 'unknown',
    pattern: withRef(
      new RegExp(`\\b(?:TRANSFER|TRF|CREDIT ALERT|PAYMENT) FROM ${NAME}${NAME_END}`),
    ),
    confidence: 0.9,
    direction: 'credit',
    examples: [
      {
        narration: `TRANSFER FROM ADA EZE /${ref}`,
        expect: { counterparty: 'ADA EZE', reference: ref },
      },
      { narration: 'CREDIT ALERT FROM ADA EZE FOR GOODS', expect: { counterparty: 'ADA EZE' } },
      { narration: `MOBILE TRF FROM ADA EZE ${ref}`, expect: { counterparty: 'ADA EZE' } },
    ],
    nonExamples: [`TRANSFER TO ADA EZE /${ref}`],
  }),
  defineRule({
    id: 'transfer_in.inward',
    category: 'transfer_in',
    channel: 'unknown',
    pattern: withRef(new RegExp(`\\bINWARD TRANSFER ${NAME}${NAME_END}`)),
    confidence: 0.9,
    direction: 'credit',
    examples: [
      {
        narration: `INWARD TRANSFER ADA EZE SESSION ${ref}`,
        expect: { counterparty: 'ADA EZE', reference: ref },
      },
    ],
    nonExamples: [`OUTWARD TRANSFER ADA EZE SESSION ${ref}`],
  }),
  defineRule({
    id: 'transfer_in.generic',
    category: 'transfer_in',
    channel: 'unknown',
    pattern: /\b(?:TRANSFER|TRF)\b/,
    confidence: 0.7,
    direction: 'credit',
    needsDirection: true,
    examples: [{ narration: 'TRANSFER', ctx: { direction: 'credit' } }],
    nonExamples: ['POS PURCHASE PALM MART TERM 12345678'],
  }),
];

export const transferOutRules = [
  defineRule({
    id: 'transfer_out.nip_dr',
    category: 'transfer_out',
    channel: 'nip',
    pattern: withRef(/^NIP DR\/(?<counterparty>[^/]+)/),
    confidence: 0.9,
    direction: 'debit',
    examples: [
      { narration: `NIP DR/ADA EZE/${ref}`, expect: { counterparty: 'ADA EZE', reference: ref } },
    ],
    nonExamples: [`NIP CR/ADA EZE/PAYMENT/${ref}`],
  }),
  defineRule({
    id: 'transfer_out.to',
    category: 'transfer_out',
    channel: 'unknown',
    pattern: withRef(new RegExp(`\\b(?:TRANSFER|TRF|PAYMENT) TO ${NAME}${NAME_END}`)),
    confidence: 0.85,
    direction: 'debit',
    examples: [
      {
        narration: `TRANSFER TO ADA EZE /${ref}`,
        expect: { counterparty: 'ADA EZE', reference: ref },
      },
      { narration: `MOBILE TRF TO ADA EZE ${ref}`, expect: { counterparty: 'ADA EZE' } },
      {
        narration: `PAYMENT TO ADA EZE REF ${ref}`,
        expect: { counterparty: 'ADA EZE', reference: ref },
      },
    ],
    nonExamples: [`TRANSFER FROM ADA EZE /${ref}`],
  }),
  defineRule({
    id: 'transfer_out.outward',
    category: 'transfer_out',
    channel: 'unknown',
    pattern: withRef(new RegExp(`\\bOUTWARD TRANSFER ${NAME}${NAME_END}`)),
    confidence: 0.9,
    direction: 'debit',
    examples: [
      {
        narration: `OUTWARD TRANSFER ADA EZE SESSION ${ref}`,
        expect: { counterparty: 'ADA EZE', reference: ref },
      },
    ],
    nonExamples: [`INWARD TRANSFER ADA EZE SESSION ${ref}`],
  }),
  defineRule({
    id: 'transfer_out.generic',
    category: 'transfer_out',
    channel: 'unknown',
    pattern: /\b(?:TRANSFER|TRF)\b/,
    confidence: 0.7,
    direction: 'debit',
    needsDirection: true,
    examples: [{ narration: 'TRANSFER', ctx: { direction: 'debit' } }],
    nonExamples: ['POS PURCHASE PALM MART TERM 12345678'],
  }),
];
