---
id: Q-001
title: quoted amounts
type: feature
rigor: lean
status: planned
---

## Spec

`tally` stops with "not an amount in cents" on a row whose amount is in double quotes, as some banks export it. A quoted amount is still an amount in cents.

### Acceptance criteria

- AC-01: `tally <file.csv>` adds an amount in double quotes like the same amount without them, when a row quotes its amount.

## Route

quick
