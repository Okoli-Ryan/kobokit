import { add, subtract } from './arithmetic';
import { kobo, type Kobo } from './kobo';

/** Plain numbers in kobo, so rows from any parser fit; each value must be a safe integer. */
export interface LedgerRow {
  debit: number;
  credit: number;
  /** The running balance printed on the statement after this row. */
  balance: number;
}

export interface ReconcileInput {
  opening: number;
  closing: number;
  rows: readonly LedgerRow[];
}

export type ReconcileProblem =
  /** A row that both pays out and pays in, or has a negative amount. */
  | { kind: 'bad-row'; index: number }
  /** The printed balance is not the previous printed balance plus credit minus debit. */
  | { kind: 'running-balance'; index: number; expected: Kobo; actual: Kobo }
  /** Opening balance plus all credits minus all debits is not the printed closing balance. */
  | { kind: 'closing-balance'; expected: Kobo; actual: Kobo };

export interface Reconciliation {
  ok: boolean;
  problems: ReconcileProblem[];
  /** Opening balance plus every credit minus every debit. */
  computedClosing: Kobo;
}

function checkRow(row: LedgerRow, index: number, previous: Kobo): ReconcileProblem | undefined {
  const debit = kobo(row.debit);
  const credit = kobo(row.credit);
  if (debit < 0 || credit < 0 || (debit > 0 && credit > 0)) return { kind: 'bad-row', index };
  const expected = subtract(add(previous, credit), debit);
  const actual = kobo(row.balance);
  return expected === actual ? undefined : { kind: 'running-balance', index, expected, actual };
}

/**
 * Checks every row against the row printed before it, then the whole statement against its
 * totals. Each row is compared with the previous *printed* balance, not a recomputed one, so one
 * altered amount is reported once, on its own row, instead of as a trail of later failures.
 */
export function reconcile(input: ReconcileInput): Reconciliation {
  const problems: ReconcileProblem[] = [];
  let previous = kobo(input.opening);
  let computed = previous;
  input.rows.forEach((row, index) => {
    const problem = checkRow(row, index, previous);
    if (problem) problems.push(problem);
    previous = kobo(row.balance);
    computed = subtract(add(computed, kobo(row.credit)), kobo(row.debit));
  });
  const closing = kobo(input.closing);
  if (computed !== closing)
    problems.push({ kind: 'closing-balance', expected: computed, actual: closing });
  return { ok: problems.length === 0, problems, computedClosing: computed };
}
