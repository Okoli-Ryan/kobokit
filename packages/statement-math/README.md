# @kobokit/statement-math

[![npm](https://img.shields.io/npm/v/@kobokit/statement-math)](https://www.npmjs.com/package/@kobokit/statement-math)
[![license](https://img.shields.io/npm/l/@kobokit/statement-math)](https://github.com/Okoli-Ryan/kobokit/blob/main/LICENSE)

Exact money arithmetic for bank statements. Amounts are whole **kobo** (1 naira = 100 kobo), never floats. No runtime dependencies.

## Contents

- [Why this exists](#why-this-exists)
- [Install](#install)
- [Quick start](#quick-start)
- [API](#api)
- [Rounding](#rounding)
- [Reconciling a statement](#reconciling-a-statement)
- [What this package does not do](#what-this-package-does-not-do)
- [Development](#development)

## Why this exists

`0.1 + 0.2` is `0.30000000000000004` in JavaScript. On a statement that drift becomes a kobo that does not exist, and a balance check that fails for no visible reason. Everything here works on integers, rounds by one written rule, and throws instead of guessing.

## Install

```bash
npm install @kobokit/statement-math
```

## Quick start

```ts
import {
  allocate,
  kobo,
  parseNaira,
  percentOf,
  ratioBps,
  formatBps,
  reconcile,
} from '@kobokit/statement-math';

const salary = parseNaira('450,000.00'); // 45_000_000
const rent = parseNaira('120,000.00');

percentOf(salary, 1050); // 10.50% of salary, in kobo
formatBps(ratioBps(rent, salary)!); // "26.67%"
allocate(kobo(10_000), [1, 1, 1]); // [3334, 3333, 3333], adds to exactly 10_000

reconcile({
  opening: 100_000,
  closing: 475_000,
  rows: [
    { debit: 0, credit: 500_000, balance: 600_000 },
    { debit: 125_000, credit: 0, balance: 475_000 },
  ],
}).ok; // true
```

## API

| Function                                        | Does                                                                                   |
| ----------------------------------------------- | -------------------------------------------------------------------------------------- |
| `kobo(n)`, `naira(n)`                           | Make a `Kobo`. Throws unless the result is a safe integer; `-0` becomes `0`            |
| `parseNaira(text)`                              | `"1,234.50"` to kobo. Strict: `1.005`, `12,34`, `₦100` throw                           |
| `formatKobo(k)`                                 | Kobo to `"1,234.50"`                                                                   |
| `add`, `subtract`, `negate`, `sum`              | Exact, and they throw on overflow                                                      |
| `scale(k, n, d)`                                | `k * n / d`, multiplied in `bigint`, rounded once                                      |
| `percentOf(k, bps)`                             | A percentage given in basis points                                                     |
| `average(list)`                                 | Mean rounded once; `undefined` for an empty list                                       |
| `allocate(k, weights)`, `splitEvenly(k, parts)` | Split with no kobo lost (largest remainder)                                            |
| `ratioBps(part, whole)`, `formatBps(b)`         | A ratio as integer basis points (10,000 = 100%); `undefined` if `whole` is not above 0 |
| `monthOf(isoDate)`                              | `"2026-03-17"` to `"2026-03"`, checked against the calendar, no `Date`                 |
| `summariseByMonth(rows)`                        | Per month: credits, debits, net, count, and a breakdown by category                    |
| `reconcile({ opening, closing, rows })`         | Checks every running balance and the closing balance                                   |

## Rounding

There is one rule: **half away from zero** (2.5 becomes 3, -2.5 becomes -3). `scale`, `percentOf`, `average` and `ratioBps` all go through the same function, and each rounds once, at the end. Banker's rounding is the usual alternative; it cancels a slight upward drift over millions of roundings but is harder to explain. If you need it, that is a deliberate change, not a flag you forgot.

## Reconciling a statement

`reconcile` returns problems as data, not exceptions:

| Problem           | Meaning                                                                      |
| ----------------- | ---------------------------------------------------------------------------- |
| `running-balance` | A row's printed balance is not the previous printed balance + credit - debit |
| `closing-balance` | Opening + all credits - all debits is not the printed closing balance        |
| `bad-row`         | A negative amount, or a row that pays in and out at once                     |

Each row is compared with the previous **printed** balance, so one changed amount is reported once, on its own row. Tested against 20 generated statements from `@kobokit/statement-generator` (untouched ones pass; tampered ones flag exactly the changed rows).

A float, `NaN` or an unsafe integer in any amount throws `RangeError`: that is a parsing bug in the caller, not a forged statement.

## What this package does not do

- **No lending judgements.** There are no affordability thresholds, scores or "good/bad" labels. Those are claims about lending practice that need a cited source. `summariseByMonth` returns sums and counts only. TODO: if you add any, cite where each number comes from.
- **No currency symbols or locale rules.** `parseNaira` accepts digits, commas and a decimal point only. TODO: confirm how real banks print amounts before widening it.
- **No `Date` handling.** Dates are `YYYY-MM-DD` strings. Time zones and times of day are out of scope.

## Development

```bash
pnpm --filter @kobokit/statement-math test
```

Tests are table-driven examples plus property tests (`fast-check`): allocations always sum to the total, `parseNaira(formatKobo(x))` returns `x`, and a scaled amount is within half a kobo of the exact answer.
