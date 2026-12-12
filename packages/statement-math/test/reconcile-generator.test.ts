import { generateStatement, tamperStatement, type Statement } from '@kobokit/statement-generator';
import { describe, expect, it } from 'vitest';
import { reconcile } from '../src';

const PERSONAS = ['salaried', 'trader', 'gig-worker', 'bettor', 'loan-stacker'];
const BANKS = ['harmattan', 'kola', 'ember', 'savanna'];

function input(statement: Statement) {
  return {
    opening: statement.openingBalance,
    closing: statement.closingBalance,
    rows: statement.transactions,
  };
}

const cases = PERSONAS.flatMap((persona, p) =>
  BANKS.map((bank, b) => ({ persona, bank, seed: `math-${p}-${b}` })),
);

describe('reconcile against generated statements', () => {
  it.each(cases)('passes an untampered $persona statement at $bank', ({ persona, bank, seed }) => {
    const { statement } = generateStatement({ seed, persona, bank, months: 3 });
    expect(reconcile(input(statement))).toMatchObject({ ok: true, problems: [] });
  });

  it.each(cases)(
    'flags exactly the tampered rows for $persona at $bank',
    ({ persona, bank, seed }) => {
      const { statement } = generateStatement({ seed, persona, bank, months: 3 });
      const tampered = tamperStatement(statement, seed, { amounts: 2 });
      const result = reconcile(input(tampered));
      const flagged = result.problems.flatMap((p) =>
        p.kind === 'running-balance' ? [p.index] : [],
      );
      const changed = (tampered.tampering?.amountChanges ?? []).map((change) => change.index);
      expect(changed).toHaveLength(2);
      expect(flagged).toEqual(changed);
      expect(result.problems.some((p) => p.kind === 'closing-balance')).toBe(true);
    },
  );
});
