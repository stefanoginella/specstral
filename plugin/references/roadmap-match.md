# Roadmap match

The roadmap rule of `plan` and `quick`: does the idea of the run match a row of `roadmap.md`? `plan` applies it before its first batch, `quick` with its routing rules, before any unit exists.

## Goal

A unit whose idea is already on the roadmap knows it: it uses the row's facts, the user decides what the unit takes, and a taken row leaves the roadmap with the work. The readers are the user, who sees each match, and later sessions, which read a roadmap without stale rows. Failure modes to avoid: a taken row left in `roadmap.md`; a row removed that the user did not give to the unit; a `## Next` or `## Later` initiative turned into a quick without a plan.

## Invariants

- Read `## Next`, `## Later`, and `## Backlog` of `.specstral/roadmap.md` on the default branch, and compare the idea with each row by meaning, not by key words. No file, or no matching row: nothing to do. Why: a row in other words holds the same idea.
- `plan`: the first batch names each matching row with its text (a backlog row also with its `B-###`) and asks which ones the initiative takes. Write the facts of each taken row into the initiative `plan.md`, and remove the row before the plan commit. Why: the user sets the scope, and a taken row then lives only in `plan.md`.
- `quick`, a matching `## Next` or `## Later` row: it fails the roadmap rule of `routing.md`. The route proposal names the row with its text and `/specstral:plan`, and says that the user can insist on a quick for a small part of it; then the quick goes on, and the row stays. Why: such a row is initiative work.
- `quick`, a matching `## Backlog` row that the draft ACs cover: the quick takes it. The goal paragraph names its `B-###`, gate 1 shows it with its text, and the close commit removes it. Why: the row must not outlive the fix.
- Remove only the taken rows, and leave every other row as it is. The removal goes in the unit's own commit on its branch, so the row leaves the default branch with the unit's merge. Why: a unit that is never merged leaves the row in place.

## Done when

- Each matching row was named to the user, each taken row is gone from `roadmap.md` after the unit's commit, and every other row is unchanged.
