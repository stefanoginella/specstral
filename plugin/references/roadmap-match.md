# Roadmap match

The roadmap rule of `plan` and `quick`: does the idea of the run match a row of `roadmap.md`? `plan` applies it in its first batch (after an explore: its first batch after the rebase), `quick` with its routing rules, before any unit exists.

## Goal

A unit whose idea is already on the roadmap knows it: it uses the row's facts, the user decides what the unit takes, and a taken row leaves the roadmap with the work. The readers are the user, who sees each match, and later sessions, which read a roadmap without stale rows. Failure modes to avoid: a taken row left in `roadmap.md`; a row removed that the user did not give to the unit; a `## Next` or `## Later` initiative turned into a quick without a plan.

## Invariants

- Read `## Next`, `## Later`, and `## Backlog` of `.specstral/roadmap.md`, and compare the idea with each row by meaning, not by key words. Read it on the default branch and on the active initiative branch; read the branch that is not checked out with `git show <branch>:.specstral/roadmap.md`, never `git switch`. No file, or no matching row: nothing to do. Why: a row in other words holds the same idea, and a routed-away idea's row lives on the initiative branch (`routing.md`).
- `plan`: the first batch names each matching row with its text (a backlog row also with its `B-###`) and asks which ones the initiative takes. Write the facts of each taken row into the initiative `plan.md`, and remove the row before the plan commit. While an initiative is in flight, a new idea that matches a row gets no second `## Next` row, and the in-flight initiative takes the row only when the user adds the idea to it. Why: the user sets the scope, and a taken row then lives only in `plan.md`.
- `quick`, a matching `## Next` or `## Later` row: it fails the roadmap rule of `routing.md`. The route proposal names the row with its text and `/specstral:plan`, and says that the user can insist on a quick for a small part of it; then the quick goes on, and the row stays. Why: such a row is initiative work.
- `quick`, a matching `## Backlog` row: gate 1 shows it with its `B-###` and its text, and says whether the quick takes it. The quick takes a row that its draft ACs cover in full: the goal paragraph names its `B-###`, and the close commit removes it. A row that the ACs cover only in part stays, and gate 1 says what of it is left. Why: the row must not outlive the fix, and the user sees each match.
- Remove only the taken rows, and leave every other row as it is. The removal goes in the unit's own commit on its branch, so the row leaves the default branch with the unit's merge. A taken row that the unit's branch does not hold (it is only on the other branch) stays there, because the merge does not remove it: the unit's record names it as taken, and the summary says on which branch it still is. Why: a unit that is never merged leaves the row in place, and a removal on one branch never reaches a row of the other.

## Done when

- Each matching row was named to the user, each taken row is gone from `roadmap.md` after the unit's commit (a row that only the other branch holds: named in the summary), and every other row is unchanged.
