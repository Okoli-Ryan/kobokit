import { describe, expect, it } from 'vitest';
import { compareMonths, monthOf, summariseByMonth, sum, kobo } from '../src';

describe('monthOf', () => {
  it.each([
    ['2026-03-17', '2026-03'],
    ['2026-12-31', '2026-12'],
    ['2024-02-29', '2024-02'],
    ['2026-01-01', '2026-01'],
  ])('%s -> %s', (date, month) => {
    expect(monthOf(date)).toBe(month);
  });

  it.each([
    '2026-02-30',
    '2025-02-29',
    '1900-02-29',
    '2026-13-01',
    '2026-00-10',
    '2026-04-31',
    '2026-3-7',
    '17/03/2026',
    '2026-03-17T10:00:00Z',
    '',
  ])('rejects %j', (date) => {
    expect(() => monthOf(date)).toThrow(SyntaxError);
  });

  it('accepts 2000-02-29 because 2000 is a leap year', () => {
    expect(monthOf('2000-02-29')).toBe('2000-02');
  });

  it('orders months across a year boundary', () => {
    const sorted = [monthOf('2027-01-05'), monthOf('2026-12-05'), monthOf('2026-02-05')].sort(
      compareMonths,
    );
    expect(sorted).toEqual(['2026-02', '2026-12', '2027-01']);
  });
});

describe('summariseByMonth', () => {
  const rows = [
    { date: '2026-02-10', debit: 0, credit: 500_000, category: 'salary' },
    { date: '2026-01-31', debit: 20_000, credit: 0, category: 'pos' },
    { date: '2026-01-05', debit: 0, credit: 100_000 },
    { date: '2026-02-12', debit: 70_000, credit: 0, category: 'pos' },
  ];

  it('groups by month, oldest first, with credits, debits and net', () => {
    const result = summariseByMonth(rows);
    expect(result.map((m) => m.month)).toEqual(['2026-01', '2026-02']);
    expect(result[0]).toMatchObject({ credits: 100_000, debits: 20_000, net: 80_000, count: 2 });
    expect(result[1]).toMatchObject({ credits: 500_000, debits: 70_000, net: 430_000, count: 2 });
  });

  it('breaks each month down by category, using "uncategorised" when none is given', () => {
    const [january] = summariseByMonth(rows);
    expect(january?.byCategory).toEqual({
      pos: { credits: 0, debits: 20_000, count: 1 },
      uncategorised: { credits: 100_000, debits: 0, count: 1 },
    });
  });

  it('leaves out a month with no rows instead of showing zero', () => {
    const gap = summariseByMonth([
      { date: '2026-01-05', debit: 0, credit: 1 },
      { date: '2026-03-05', debit: 0, credit: 1 },
    ]);
    expect(gap.map((m) => m.month)).toEqual(['2026-01', '2026-03']);
  });

  it('returns nothing for no rows', () => {
    expect(summariseByMonth([])).toEqual([]);
  });

  it('reports a negative net when more went out than came in', () => {
    const [month] = summariseByMonth([{ date: '2026-05-01', debit: 900, credit: 100 }]);
    expect(month?.net).toBe(-800);
  });

  it('keeps month totals equal to the sum of the rows, whatever the order', () => {
    const total = (key: 'credit' | 'debit') => sum(rows.map((row) => kobo(row[key])));
    const months = summariseByMonth([...rows].reverse());
    expect(sum(months.map((m) => m.credits))).toBe(total('credit'));
    expect(sum(months.map((m) => m.debits))).toBe(total('debit'));
  });

  it('refuses a bad date or a fractional amount instead of guessing', () => {
    expect(() => summariseByMonth([{ date: '2026-02-30', debit: 0, credit: 1 }])).toThrow(
      SyntaxError,
    );
    expect(() => summariseByMonth([{ date: '2026-02-03', debit: 0.5, credit: 0 }])).toThrow(
      RangeError,
    );
  });
});
