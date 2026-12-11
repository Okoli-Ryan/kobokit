import { describe, expect, it } from 'vitest';
import { reconcile } from '../src';

const rows = [
  { debit: 0, credit: 500_000, balance: 600_000 },
  { debit: 100_000, credit: 0, balance: 500_000 },
  { debit: 25_000, credit: 0, balance: 475_000 },
];
const good = { opening: 100_000, closing: 475_000, rows };

describe('reconcile', () => {
  it('passes a consistent statement', () => {
    expect(reconcile(good)).toEqual({ ok: true, problems: [], computedClosing: 475_000 });
  });

  it('passes an empty statement whose closing equals its opening', () => {
    expect(reconcile({ opening: 5, closing: 5, rows: [] }).ok).toBe(true);
    expect(reconcile({ opening: 5, closing: 6, rows: [] }).ok).toBe(false);
  });

  it('flags one altered amount once, on its own row, and the closing total', () => {
    const forged = rows.map((row, i) => (i === 1 ? { ...row, debit: 40_000 } : row));
    const result = reconcile({ ...good, rows: forged });
    expect(result.ok).toBe(false);
    expect(result.problems).toEqual([
      { kind: 'running-balance', index: 1, expected: 560_000, actual: 500_000 },
      { kind: 'closing-balance', expected: 535_000, actual: 475_000 },
    ]);
  });

  it('flags a wrong printed closing balance', () => {
    const result = reconcile({ ...good, closing: 999 });
    expect(result.problems).toEqual([{ kind: 'closing-balance', expected: 475_000, actual: 999 }]);
  });

  it('flags a row that pays in and out at once, and a negative amount', () => {
    const both = reconcile({ opening: 0, closing: 0, rows: [{ debit: 5, credit: 5, balance: 0 }] });
    expect(both.problems[0]).toEqual({ kind: 'bad-row', index: 0 });
    const negative = reconcile({
      opening: 0,
      closing: 5,
      rows: [{ debit: -5, credit: 0, balance: 5 }],
    });
    expect(negative.problems[0]).toEqual({ kind: 'bad-row', index: 0 });
  });

  it('refuses a non-integer amount instead of comparing floats', () => {
    expect(() => reconcile({ opening: 0, closing: 0.5, rows: [] })).toThrow(RangeError);
    expect(() =>
      reconcile({ opening: 0, closing: 0, rows: [{ debit: 0.1 + 0.2, credit: 0, balance: 0 }] }),
    ).toThrow(RangeError);
  });
});
