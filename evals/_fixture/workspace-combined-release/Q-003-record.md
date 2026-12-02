
## Route

quick

## Checklist

- [x] AC-01: an amount with a currency code counts like the same amount without it
- [x] review
- [x] verify

## AC tests

- {{test_commit}}: npm test → 1 failing: not an amount in cents: 2026-01-02,1250 EUR
- Q-003.AC-01: workspace/test/currency.test.ts: total reads an amount with a currency code after it

## Client commits

- {{test_commit}}: test: cover an amount with a currency code
- {{code_commit}}: fix(tally): read an amount with a currency code
