import { MONTH, withRef } from './helpers';
import { defineRule } from './rule';

// TODO: verify against real redacted narrations; these patterns come from generic vocabulary.
export const salaryRules = [
  defineRule({
    id: 'salary.nip_payroll',
    category: 'salary',
    channel: 'nip',
    pattern: withRef(/^NIP CR\/(?<counterparty>[^/]+)\/(?:PAYROLL|SALARY)\b/),
    confidence: 0.97,
    direction: 'credit',
    examples: [
      {
        narration: 'NIP CR/SOME EMPLOYER LTD/PAYROLL JANUARY/1234567890',
        expect: { counterparty: 'SOME EMPLOYER LTD', reference: '1234567890' },
      },
    ],
    nonExamples: ['NIP CR/ADA EZE/PAYMENT/1234567890'],
  }),
  defineRule({
    id: 'salary.month_employer',
    category: 'salary',
    channel: 'unknown',
    pattern: new RegExp(`\\bSALARY ${MONTH} (?:- )?(?<counterparty>.+)$`),
    confidence: 0.95,
    direction: 'credit',
    examples: [
      {
        narration: 'SALARY JANUARY SOME EMPLOYER LTD',
        expect: { counterparty: 'SOME EMPLOYER LTD' },
      },
      {
        narration: 'STAFF SALARY MARCH - SOME EMPLOYER LTD',
        expect: { counterparty: 'SOME EMPLOYER LTD' },
      },
    ],
    nonExamples: ['SALARY ADVANCE LOAN REPAYMENT'],
  }),
  defineRule({
    id: 'salary.payroll_credit',
    category: 'salary',
    channel: 'unknown',
    pattern: /\bPAYROLL CREDIT (?<counterparty>.+?)(?: REF (?<reference>\d+))?$/,
    confidence: 0.95,
    direction: 'credit',
    examples: [
      {
        narration: 'PAYROLL CREDIT SOME EMPLOYER LTD REF 1234567890',
        expect: { counterparty: 'SOME EMPLOYER LTD', reference: '1234567890' },
      },
    ],
    nonExamples: ['LOAN CREDIT SOME COMPANY REF 1234567890'],
  }),
  defineRule({
    id: 'salary.keyword',
    category: 'salary',
    channel: 'unknown',
    pattern: withRef(/\b(?:SALARY|PAYROLL|WAGES)\b/),
    confidence: 0.85,
    direction: 'credit',
    examples: [{ narration: 'SALARY PAYMENT 1234567890' }, { narration: 'WAGES FOR THE MONTH' }],
    nonExamples: ['TRANSFER FROM ADA EZE /1234567890'],
  }),
];
