# Narration parser eval

Seed "eval", 20 statements of 6 months.

## Shipped placeholder merchants only (live model)

- Narrations: 5503
- Handled by rules (confidence at or above the threshold): 96.5%
- Rules-only accuracy (an unmatched narration counts as wrong): 97.0%
- LLM calls: 1 (0.02 per 100 narrations), 15 unique narrations sent
- Tokens (actual): 822 in, 566 out
- Estimated cost: not estimated (set OPENAI_PRICE_INPUT_PER_MTOK and OPENAI_PRICE_OUTPUT_PER_MTOK, USD per million tokens)
- Accuracy with LLM fallback: 98.7%

| Category          | Support | Recall (rules) | Precision (rules) | Recall (rules + LLM) |
| ----------------- | ------: | -------------: | ----------------: | -------------------: |
| airtime_data      |     398 |         100.0% |            100.0% |               100.0% |
| atm               |     145 |         100.0% |            100.0% |               100.0% |
| bank_charge       |     984 |         100.0% |            100.0% |               100.0% |
| betting           |     342 |          52.0% |            100.0% |                78.9% |
| bill              |     113 |         100.0% |            100.0% |               100.0% |
| loan_disbursement |      58 |         100.0% |            100.0% |               100.0% |
| loan_repayment    |     135 |         100.0% |            100.0% |               100.0% |
| other             |       0 |            n/a |              0.0% |                  n/a |
| pos               |    1287 |         100.0% |            100.0% |               100.0% |
| reversal          |      47 |         100.0% |            100.0% |               100.0% |
| salary            |      72 |         100.0% |            100.0% |               100.0% |
| transfer_in       |    1203 |         100.0% |            100.0% |               100.0% |
| transfer_out      |     719 |         100.0% |             90.9% |               100.0% |

Most common mistakes (rules only):

- betting -> other: 92 (e.g. `GOLDDRAW SPORTS DEPOSIT VIA WEB`)
- betting -> transfer_out: 72 (e.g. `TRANSFER TO TIGERSTAKE /4133278882`)

## With the generator's fictional brands known (live model)

- Narrations: 5503
- Handled by rules (confidence at or above the threshold): 100.0%
- Rules-only accuracy (an unmatched narration counts as wrong): 100.0%
- LLM calls: 0 (0.00 per 100 narrations), 0 unique narrations sent
- Tokens (actual): 0 in, 0 out
- Estimated cost: not estimated (set OPENAI_PRICE_INPUT_PER_MTOK and OPENAI_PRICE_OUTPUT_PER_MTOK, USD per million tokens)
- Accuracy with LLM fallback: 100.0%

| Category          | Support | Recall (rules) | Precision (rules) | Recall (rules + LLM) |
| ----------------- | ------: | -------------: | ----------------: | -------------------: |
| airtime_data      |     398 |         100.0% |            100.0% |               100.0% |
| atm               |     145 |         100.0% |            100.0% |               100.0% |
| bank_charge       |     984 |         100.0% |            100.0% |               100.0% |
| betting           |     342 |         100.0% |            100.0% |               100.0% |
| bill              |     113 |         100.0% |            100.0% |               100.0% |
| loan_disbursement |      58 |         100.0% |            100.0% |               100.0% |
| loan_repayment    |     135 |         100.0% |            100.0% |               100.0% |
| pos               |    1287 |         100.0% |            100.0% |               100.0% |
| reversal          |      47 |         100.0% |            100.0% |               100.0% |
| salary            |      72 |         100.0% |            100.0% |               100.0% |
| transfer_in       |    1203 |         100.0% |            100.0% |               100.0% |
| transfer_out      |     719 |         100.0% |            100.0% |               100.0% |

Most common mistakes (rules only):
_None._
