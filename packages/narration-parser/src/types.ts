export const CATEGORIES = [
  'salary',
  'transfer_in',
  'transfer_out',
  'pos',
  'atm',
  'airtime_data',
  'bill',
  'betting',
  'loan_disbursement',
  'loan_repayment',
  'bank_charge',
  'reversal',
  'other',
] as const;
export type Category = (typeof CATEGORIES)[number];

/** How the money moved. `unknown` is a real answer: some narrations do not say. */
export const CHANNELS = [
  'nip',
  'pos',
  'atm',
  'web',
  'ussd',
  'mobile_app',
  'agent',
  'unknown',
] as const;
export type Channel = (typeof CHANNELS)[number];

export type Direction = 'debit' | 'credit' | 'unknown';

export interface ParseContext {
  /** Integer kobo, by the monorepo convention (never a float). Rules ignore it; the LLM may see it. */
  amount?: number;
  direction?: 'debit' | 'credit';
  /** The statement's bank format family. Reserved: no rule uses it yet. */
  bankFormat?: string;
}

export interface ParsedNarration {
  channel: Channel;
  direction: Direction;
  counterparty?: string;
  bankName?: string;
  reference?: string;
  category: Category;
  /** 0 to 1. Not a probability: see the README for what it means on each path. */
  confidence: number;
  source: 'rule' | 'llm';
  /** Set when `source` is `rule`. */
  ruleId?: string;
}

/** The direction each category implies; `other` has none, so it is absent. */
export const CATEGORY_DIRECTION: Readonly<Partial<Record<Category, 'debit' | 'credit'>>> = {
  salary: 'credit',
  transfer_in: 'credit',
  loan_disbursement: 'credit',
  reversal: 'credit',
  transfer_out: 'debit',
  pos: 'debit',
  atm: 'debit',
  airtime_data: 'debit',
  bill: 'debit',
  betting: 'debit',
  loan_repayment: 'debit',
  bank_charge: 'debit',
};
