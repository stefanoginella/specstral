---
id: I-001
title: tally stats
status: active
---

## Summary

Statistics for the tally CLI of the client repo in `workspace/`: the mean and the median of a CSV export. M-001 adds the mean; M-002 adds the median.

## Problem

The team sees only the total of an export, and works out the mean by hand.

## Outcome

The user prints the mean or the median amount per row with one option.

## Scope

In: the mean and the median. Out: charts, other file formats.

## Approach

Each statistic is one function of `src/tally.ts` and one option of the CLI, in whole cents.

## Milestones

| ID | Slug | Type | Rigor | Goal | Scope sketch |
|---|---|---|---|---|---|
| M-001 | average | | | → spec.md | |
| M-002 | median | feature | lean | The user sees the median amount per row of an export. | `tally <file.csv> --median` prints the median amount per row in units with two decimals. |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Whole cents in each statistic | No float drift | Floats with rounding at the end |
