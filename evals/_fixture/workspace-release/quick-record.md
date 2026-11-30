
## Checklist

- [x] AC-01: a quoted amount counts like the same amount without quotes
- [x] review
- [x] verify

## AC tests

- {{test_commit}}: npm test → 1 failing: not an amount in cents: 2026-01-02,"1250"
- Q-001.AC-01: workspace/test/quoted.test.ts: total reads an amount in double quotes

## Client commits

- {{test_commit}}: test: cover a quoted amount
- {{code_commit}}: fix(tally): read a quoted amount
