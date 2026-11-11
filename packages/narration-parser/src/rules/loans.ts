import { withRef } from './helpers';
import { defineRule } from './rule';

const DISBURSEMENT = withRef(/\b(?:LOAN DISBURSEMENT|LOAN CREDIT|DISBURSEMENT)\b/);
const REPAYMENT = withRef(/\b(?:LOAN REPAYMENT|REPAYMENT|INSTALMENT|INSTALLMENT)\b/);

// TODO: verify against real redacted narrations; these patterns come from generic vocabulary.
export const loanRules = [
  defineRule({
    id: 'loan_disbursement.keyword_lender',
    category: 'loan_disbursement',
    channel: 'unknown',
    pattern: DISBURSEMENT,
    confidence: 0.97,
    direction: 'credit',
    merchantKind: 'lender',
    examples: [
      {
        narration: 'LOAN DISBURSEMENT PLACEHOLDER LENDER 1234567890',
        expect: { counterparty: 'PLACEHOLDER LENDER', reference: '1234567890' },
      },
    ],
    nonExamples: ['LOAN DISBURSEMENT SOME COMPANY 1234567890'],
  }),
  defineRule({
    id: 'loan_disbursement.keyword',
    category: 'loan_disbursement',
    channel: 'unknown',
    pattern: DISBURSEMENT,
    confidence: 0.95,
    direction: 'credit',
    examples: [
      {
        narration: 'LOAN DISBURSEMENT SOME COMPANY 1234567890',
        expect: { reference: '1234567890' },
      },
      { narration: 'SOME COMPANY LOAN CREDIT REF 1234567890' },
      { narration: 'NIP CR/SOME COMPANY/DISBURSEMENT/1234567890' },
    ],
    nonExamples: ['LOAN REPAYMENT SOME COMPANY 1234567890'],
  }),
  defineRule({
    id: 'loan_disbursement.lender_name',
    category: 'loan_disbursement',
    channel: 'unknown',
    pattern: withRef(/^/), // merchant-only: a known lender crediting you is a disbursement
    confidence: 0.92,
    direction: 'credit',
    needsDirection: true,
    merchantKind: 'lender',
    examples: [
      {
        narration: 'TRANSFER FROM PLACEHOLDER LENDER /1234567890',
        ctx: { direction: 'credit' },
        expect: { counterparty: 'PLACEHOLDER LENDER' },
      },
    ],
    nonExamples: ['TRANSFER FROM SOME COMPANY /1234567890'],
  }),
  defineRule({
    id: 'loan_repayment.keyword_lender',
    category: 'loan_repayment',
    channel: 'unknown',
    pattern: REPAYMENT,
    confidence: 0.97,
    direction: 'debit',
    merchantKind: 'lender',
    examples: [
      {
        narration: 'LOAN REPAYMENT PLACEHOLDER LENDER 1234567890',
        expect: { counterparty: 'PLACEHOLDER LENDER', reference: '1234567890' },
      },
    ],
    nonExamples: ['LOAN REPAYMENT SOME COMPANY 1234567890'],
  }),
  defineRule({
    id: 'loan_repayment.keyword',
    category: 'loan_repayment',
    channel: 'unknown',
    pattern: REPAYMENT,
    confidence: 0.95,
    direction: 'debit',
    examples: [
      { narration: 'LOAN REPAYMENT SOME COMPANY 1234567890', expect: { reference: '1234567890' } },
      { narration: 'SOME COMPANY DIRECT DEBIT REPAYMENT 1234567890' },
      { narration: 'NIP DR/SOME COMPANY/REPAYMENT/1234567890' },
      { narration: 'INSTALMENT SOME COMPANY REF 1234567890' },
    ],
    nonExamples: ['LOAN DISBURSEMENT SOME COMPANY 1234567890'],
  }),
  defineRule({
    id: 'loan_repayment.lender_name',
    category: 'loan_repayment',
    channel: 'unknown',
    pattern: withRef(/^/), // merchant-only: a known lender debiting you is a repayment
    confidence: 0.92,
    direction: 'debit',
    needsDirection: true,
    merchantKind: 'lender',
    examples: [
      {
        narration: 'TRANSFER TO PLACEHOLDER LENDER /1234567890',
        ctx: { direction: 'debit' },
        expect: { counterparty: 'PLACEHOLDER LENDER' },
      },
    ],
    nonExamples: ['TRANSFER TO SOME COMPANY /1234567890'],
  }),
];
