---
id: Q-010
title: plan and quick match the idea with the roadmap
type: feature
rigor: lean
status: defined
spec_hash: b216b1d9f134b9a835524516a8c45549506db8e8d2d90cc40a4bad8c95566fcc
---

## Spec

`/specstral:plan` reads the `## Backlog` and `## Next` rows of `roadmap.md` but has no rule to compare the idea with them, and `/specstral:quick` never reads `roadmap.md`. So an idea that is already a roadmap row starts a unit that does not know it: the row's facts go unused, a `## Next` or `## Later` initiative can turn into a quick without a plan, and the row stays after the work that took it (for example a `B-###` row that a quick fixes). Both commands compare the idea with the open rows of `## Next`, `## Later`, and `## Backlog` by meaning, name each match to the user, and the row that the unit takes over leaves `roadmap.md`.

### Acceptance criteria

- AC-01: The first plan question batch names each `## Next`, `## Later`, or `## Backlog` row that matches the idea, with its text, and asks which of them the initiative takes, when the idea matches a roadmap row.
- AC-02: The quick asks one route question that names the matching row and `/specstral:plan`, before any `specstral new Q`, when the idea matches a `## Next` or `## Later` row; its gate-1 question names the matching row, when the idea matches a `## Backlog` row.
- AC-03: The rows that a plan or a quick takes are gone from `roadmap.md` in the unit's own commit, and every other row is unchanged, when the unit takes a roadmap row.

## Route

quick

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A quick idea that matches a `## Next` or `## Later` row gets the route proposal to `/specstral:plan` with that row; when the user insists on a quick for a small part, the row stays | The user's answer; such a row is initiative-sized by its place | Name it at gate 1 and go on; always route away |
| D-02 | A taken row leaves `roadmap.md` in the unit's own commit (the plan commit, or the quick's close commit), so it leaves the default branch with the unit's merge | The user's answer; no change to `release`, and the fact then lives only in `plan.md` or `Q-###.md` | `release` removes it as a done row |
| D-03 | `plan` lists the matching rows in its first batch and asks which ones the initiative takes; each taken row goes into the initiative `plan.md` | The user's answer; a match by meaning needs the user's eye, and the user sets the scope | Take every matching row |
| D-04 | `quick` reads `## Next`, `## Later`, and `## Backlog` of `roadmap.md` in full and matches by meaning | The user's answer; a key-term search misses a row in other words (cost: up to about 3.7k tokens per quick, near B-029) | Search for the idea's key terms |
