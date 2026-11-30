---
id: M-001
changelog:
  - "Added: `tally <file.csv> --average` prints the mean amount per row."
---

## Checklist

- [x] AC-01: the average prints the mean amount per row, rounded down to the cent
- [x] AC-02: the average of a file with only the header is 0.00
- [x] review
- [x] verify
- [x] uat

## AC tests

- {{test_commit}}: npm test → 2 failing: average is not exported yet
- M-001.AC-01: workspace/test/average.test.ts: average is the mean amount per row, rounded down to the cent
- M-001.AC-02: workspace/test/average.test.ts: average of a file with only the header is 0.00

## Client commits

- {{test_commit}}: test: add the average tests
- {{code_commit}}: feat(tally): add the average

## UAT log

- 2026-11-28: the user ran `tally expenses.csv --average` and accepted M-001.
