/** A calendar month such as "2026-03". Made only from a checked ISO date, never from a Date. */
export type MonthKey = string & { readonly __unit: 'month' };

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return leap ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/**
 * "2026-03-17" -> "2026-03". The date is checked against the real calendar (no 2026-02-30), and
 * no `Date` object is created, so the result cannot shift a day with the machine's timezone.
 */
export function monthOf(isoDate: string): MonthKey {
  const match = ISO_DATE.exec(isoDate);
  const [, year = '', month = '', day = ''] = match ?? [];
  if (!match || !isRealDate(Number(year), Number(month), Number(day))) {
    throw new SyntaxError(`Not a valid ISO date (YYYY-MM-DD): "${isoDate}"`);
  }
  return `${year}-${month}` as MonthKey;
}

function isRealDate(year: number, month: number, day: number): boolean {
  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month);
}

/** Months in calendar order. Plain string comparison is correct because the format is fixed-width. */
export function compareMonths(a: MonthKey, b: MonthKey): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
