import { add, subtract } from './arithmetic';
import { kobo, ZERO, type Kobo } from './kobo';
import { compareMonths, monthOf, type MonthKey } from './months';

export interface SummaryRow {
  /** ISO date, YYYY-MM-DD. */
  date: string;
  debit: number;
  credit: number;
  /** Any label the caller uses, such as the parser's category; rows without one go under "uncategorised". */
  category?: string;
}

export interface CategoryTotal {
  credits: Kobo;
  debits: Kobo;
  count: number;
}

export interface MonthSummary {
  month: MonthKey;
  credits: Kobo;
  debits: Kobo;
  /** Credits minus debits. Negative when more went out than came in. */
  net: Kobo;
  count: number;
  byCategory: Record<string, CategoryTotal>;
}

export const UNCATEGORISED = 'uncategorised';

function emptyTotal(): CategoryTotal {
  return { credits: ZERO, debits: ZERO, count: 0 };
}

function addRow(total: CategoryTotal, credit: Kobo, debit: Kobo): CategoryTotal {
  return {
    credits: add(total.credits, credit),
    debits: add(total.debits, debit),
    count: total.count + 1,
  };
}

function finish(
  month: MonthKey,
  total: CategoryTotal,
  byCategory: Record<string, CategoryTotal>,
): MonthSummary {
  return { month, ...total, net: subtract(total.credits, total.debits), byCategory };
}

/**
 * Totals per calendar month, oldest first. A month with no rows is absent rather than shown as
 * zero, because "no statement data" and "nothing happened" are different facts.
 * Only sums and counts: no judgement about what the numbers mean for a lender.
 */
export function summariseByMonth(rows: readonly SummaryRow[]): MonthSummary[] {
  const months = new Map<
    MonthKey,
    { total: CategoryTotal; byCategory: Record<string, CategoryTotal> }
  >();
  for (const row of rows) {
    const key = monthOf(row.date);
    const credit = kobo(row.credit);
    const debit = kobo(row.debit);
    const entry = months.get(key) ?? { total: emptyTotal(), byCategory: {} };
    const label = row.category ?? UNCATEGORISED;
    entry.byCategory[label] = addRow(entry.byCategory[label] ?? emptyTotal(), credit, debit);
    entry.total = addRow(entry.total, credit, debit);
    months.set(key, entry);
  }
  return [...months.entries()]
    .sort(([a], [b]) => compareMonths(a, b))
    .map(([month, { total, byCategory }]) => finish(month, total, byCategory));
}
