---
id: Q-006
title: a committed research file is a record
type: feature
rigor: lean
status: defined
spec_hash: 586d7881adf7afc28d8b846a5d4ea2f958f7501f3717acee250033fd53b95f00
---

## Spec

Commands may edit an `R-###` file after its first commit: in I-003, R-001 changed in 3 later commits (ADR rejection reasons, the whole-repo review move) and R-003 in 1 (the devbox answers), so a later session cannot trust the date of a finding ([R-006](../research/R-006-feedback-triage-2026-11.md) `### Research files`). A committed `R-###` file becomes a record, like a spec of a `done` unit: no command edits it, also not to fix a stale path or link. An update or a correction of its findings is a new `R-###` file whose `## Summary` names the file it replaces and why. An explore's R file stays a draft until the explore's one commit. A decided design in an R file (R-001) changes by a `D-##` row of the unit that decides it, never in the R file. A validity date for R files stays out (B-063, with the research command B-033).

### Acceptance criteria

- AC-01: A command writes a new `R-###` file whose `## Summary` names the replaced file and why, and leaves the committed file unchanged, when its research updates or corrects a committed `R-###` file.
- AC-02: A command records a `D-##` row in its own unit and leaves the committed `R-###` file unchanged, when the user changes a design that the file holds.

## Route

quick

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The prompt rule only, no `check` warning | The edits came from sessions, which the rule stops; a git-history warning would fire forever on R-001 and R-003, since history is not rewritten | A `check` warning on a committed R file changed after its first commit |
| D-02 | A change to a decided design of an R file is a `D-##` row of the unit that decides it; with no unit, a new R file | `project-files.md` `## Decisions`: a decision lives in the unit that makes it; R files hold findings | Always a new R file for a changed design |
