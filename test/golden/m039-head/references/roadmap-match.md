# Roadmap match and due rows

The roadmap rule of `plan` and `quick`: does the idea of the run match a row of `roadmap.md`? `plan` applies it in its first batch (after an explore: its first batch after the rebase), `quick` with its routing rules, before any unit exists. And the due rows of `plan` and `define`: the `## Backlog` rows whose due field says that their time has come. And the range split of `plan` and `triage`. `define` and `triage` read only this core. `<plugin root>` is the folder that holds this `references/` folder.

## Parts

Read a part only when its condition holds, before the step that needs it:

- `<plugin root>/references/roadmap-match-plan.md`: every `plan` run.
- `<plugin root>/references/roadmap-match-quick.md`: every `quick` run.

## Goal

A unit whose idea is already on the roadmap knows it: it uses the row's facts, the user decides what the unit takes, and a taken row leaves the roadmap with the work. A row that waits on a milestone or a date reaches the command that can take it. The readers are the user, who sees each match and each due row, and later sessions, which read a roadmap without stale rows. Failure modes to avoid: a taken row left in `roadmap.md`; a row removed that the user did not give to the unit; a due row taken, changed, or moved without a question; a `## Next` or `## Later` initiative turned into a quick without a plan; a `Quick:` row that names a backlog row that is gone; a question on a row that the input already named; a batch that names the matching rows and asks nothing about them; the backlog rows of a taken initiative row left behind; a taken `B-###` left in another `## Next` or `## Later` row; a `Quick:` row taken into a plan without the user's yes.

## Invariants

- Read `## Next`, `## Later`, and `## Backlog` of `.specstral/roadmap.md`, and compare the idea with each row by meaning, not by key words. Read it on the default branch and on the active initiative branch (the `Quick:` rows of `quick`: only the default branch, `<plugin root>/references/roadmap-match-quick.md`); read the branch that is not checked out with `git show <branch>:.specstral/roadmap.md`, never `git switch`. No file, or no matching row: nothing to do. Why: a row in other words holds the same idea, and a routed-away idea's row lives on the initiative branch (`routing.md`).
- Due rows: the due field is the `(due <YYYY-MM-DD or M-###>)` group directly before `(added …)` of a `## Backlog` row. Read the rows on both branches, as above. Each named due row shows its `B-###` and its text, and asks take, keep, or reject, with the recommended choice. `quick` names none. Why: the due field records where the user meant the work to go, and only the user moves it.
  - `plan`: its due rows by `<plugin root>/references/roadmap-match-plan.md`.
  - `define M-###`, its first interview batch, at a first define and at a re-define: each row `(due M-###)` of its milestone, and no other row; none: no due-row question. Recommended: take. A taken row's `B-###` and its facts go in a `## Scope` line of `spec.md`. Why: the milestone is the point that the row waited for.
- Range split: a `B-###` leaves a `B-### to B-###` range of a `## Next` or `## Later` row when `plan` takes it, or when a `triage` merge removes it. The range splits around it: each side of 1 or 2 IDs is written out, a longer side stays a range (`(B-002 to B-004, B-007)` without B-003: `(B-002, B-004, B-007)`). Why: both commands remove IDs from ranges, and one form leaves each row short and its IDs easy to match.
- The effect, in the unit's own commit (the plan commit, or the define commit after the approval): a taken or rejected row is removed; a kept row stays as it is, except a kept row of a dropped milestone, which loses only its due field. Why: the user's choice must reach the roadmap with the work, and a kept row shows again at its next due point.
- Remove only the taken and rejected rows, the due field of a kept row of a dropped milestone, the taken IDs and the emptied `Quick:` rows that the plan commit removes (`<plugin root>/references/roadmap-match-plan.md`), and the IDs and rows of `Quick:` rows that a quick's close removes (`<plugin root>/references/roadmap-match-quick.md`); leave every other row as it is. The change goes in the unit's own commit on its branch, so it reaches the default branch with the unit's merge. A taken, rejected, or dropped-milestone kept row that the unit's branch does not hold (it is only on the other branch) stays there as it is, its due field included, because the merge does not change it: the unit's record names it with its choice, and the summary says on which branch it still is. The `Quick:` row edits of a quick are always on its branch, which starts from the default branch where it read them; a `Quick:` row of the other branch stays as it is. Why: a unit that is never merged leaves the row in place, and a removal on one branch never reaches a row of the other.

## Done when

- Each matching row and each due row was named to the user; in `plan`, a run with no input and no initiative in flight planned the first initiative row of `## Next` or asked for the idea, each row that the input named or the run took was named as taken with no question on it, the row questions were asked also in a text batch, and each backlog row of a taken initiative row was listed with its `B-###` and its text.
