---
id: M-026
---

## Checklist

- [ ] AC-01: check refuses a due value that is no real date or no known M-###
- [ ] AC-02: check gives no finding for a `## Deferred` line; the roadmap template has no `## Deferred`
- [ ] AC-03: status prints one `Due:` line per due row, before an unchanged `Next:`
- [ ] AC-04: the status skill names each due row with its text and command
- [ ] AC-05: a new backlog row gets a due field only at a named milestone or date
- [ ] review
- [ ] verify

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-07 | A due value that is no `YYYY-MM-DD` real date and no `M-###` is an error of the existing `section` rule (the `## Backlog` line contract); an `M-###` that is not known stays an error of the existing `reference` rule, on the same line | No new rule name in the `check` output, and one finding per problem: the `reference` rule already reports an unknown ID on its line | A new rule `due` for both, which reports an unknown ID twice or needs an exception in the `reference` rule |
| D-08 | The eval runs of M-026 stay under a $60 cap | The user's pick (2026-12-07): the 2 new cases red once and green at 3 runs, the core and reached smoke cases once, and room for 2 rerun rounds or the skipped heavy cases | $40 (one rerun round); $25 (no rerun round) |
