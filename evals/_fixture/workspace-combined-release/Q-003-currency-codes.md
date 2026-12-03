---
id: Q-003
title: currency codes
type: feature
rigor: lean
status: planned
---

## Spec

`tally` stops with "not an amount in cents" on a row whose amount has a currency code after it, such as `1250 EUR`, as some banks export it. Such an amount is still an amount in cents.

### Acceptance criteria

- AC-01: `tally <file.csv>` adds an amount with a three-letter currency code after it like the same amount without it, when a row names its currency.
