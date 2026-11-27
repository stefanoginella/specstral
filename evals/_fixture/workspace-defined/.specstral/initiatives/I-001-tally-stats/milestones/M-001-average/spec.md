---
id: M-001
title: average
type: feature
rigor: lean
uat: yes
status: planned
---

## Goal

The user sees the mean amount per row of a CSV export, next to the total.

## Scope

- `tally <file.csv> --average` prints the mean amount per row of the file, in units with two decimals.

## Out of scope

- The median: a later milestone.

## Acceptance criteria

- AC-01: `tally <file.csv> --average` prints the mean amount per row in units with two decimals, rounded down to the cent, when the file has at least one row.
- AC-02: `tally <file.csv> --average` prints "0.00", when the file has only the header.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Round the mean down to the cent | Amounts stay whole cents | Round half up: a mean can exceed the largest row |
