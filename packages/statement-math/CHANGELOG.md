# @kobokit/statement-math

## 0.1.0

### Minor Changes

- 6ca3c55: First real release: exact, float-free money arithmetic for bank statements. Amounts are whole kobo. Includes a strict `parseNaira` and `formatKobo`, `add`/`subtract`/`sum`, `scale`, `percentOf` and `average` with one rounding rule (half away from zero, applied once, multiplied in `bigint`), `allocate` and `splitEvenly` (largest remainder, no kobo lost), integer basis-point ratios, `reconcile` (running-balance and closing-balance checks that report the rows that break), and `monthOf` and `summariseByMonth` for calendar-month totals without `Date`. No runtime dependencies and no lending judgements.
