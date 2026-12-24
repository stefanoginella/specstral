---
id: Q-001
title: the average of an export with no rows
type: feature
rigor: lean
status: planned
---

## Spec

`tally <file.csv> --average` prints `NaN.NaN` when the export has only its header, as for a month with no expenses. It prints `0.00`.

### Acceptance criteria

- AC-01: `tally <file.csv> --average` prints `0.00`, when the file has only the header.

## Route

quick
