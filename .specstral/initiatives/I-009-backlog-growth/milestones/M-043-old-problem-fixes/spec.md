---
id: M-043
title: old problem fixes
type: feature
rigor: lean
uat: no
status: done
spec_hash: cd501802c4ab39d74775d22da6107459cc684b482328365d7c0b6e1f27d267f0
ac_test_commits:
  - 1d15ec6f405cfec2edd772c50482906f30590471 cf9db3532a04
  - 86557b3c6c2f276bebd286fa6ee03f989259820c cd501802c4ab
---

## Goal

A quick that works in an area also fixes the small old problems of the same kind that its review finds there, so that they do not become new rows. Today the review of a quick only lists such a problem, or gives it a backlog row: 5 of the 8 rows that one quick of a second project added were old problems that its review found (I-009 `## Approach`). This milestone is for the user of any Specstral project, who otherwise plans a second quick for the same file.

## Scope

- The review of a quick, at both rigors (I-009 D-04): at most 3 old problems (findings marked `pre-existing`, outside the quick's spec), of the same kind of bug as the quick's own work (D-01, D-02), only in files that the quick already changes, in the fix rounds of the review.
- An old problem that is not fixed keeps the row rule of M-042 (AC-06): a backlog row, or `listed` with none.
- The backlog rows and the changelog entries of the fixed old problems, at the close of the quick.
- The spec files first, in the same branch, by I-009 `## Approach` (Where the rules live); the user docs (`docs/commands.md`); the smoke eval cases of the new behavior.
- The prompts of `quick` and `backlog-rows.md` have almost no room left (M-042 `report.md` `## Summary`), so the new rules need a part of their own, or an equal cut.

## Out of scope

- Old problems that the review of a milestone or of a `uat` fix finds: AC-06 decides on their row.
- Quicks of the types `docs` and `guard`: they have no tests, and each fix needs one (D-04).
- Fixes of prompts and docs with no test that can fail first (D-04).
- An extra search for old problems (D-05).

## Acceptance criteria

- AC-01: `## Findings` of `Q-###.md` shows an old problem as `fixed in <commit> (red: <failure summary>)`, its wrong behavior is gone, and a new test covers it, when the review of a quick reports it in a file that the quick already changes, it would get a row by AC-06, and it is the same mistake as the bug that the quick fixes, or as a bug in the quick's new code that the review finds and that gets fixed.
- AC-02: At most 3 old problems are fixed in one quick, the most severe first, also when the quick runs over several sessions, and each further one ends by AC-06, when the review reports more than 3 that fit AC-01.
- AC-03: The code of an old problem stays unchanged, and the problem ends by AC-06, when it is another mistake than in AC-01, when its fix needs a change in a file that the quick does not change (test files apart), when no failing test can be written for it, or when its fix would change an AC, an AC test, a public interface, a schema, or a stored data format.
- AC-04: An old problem ends as `listed: no reproduction (<what was tried>)`, with no row and no code change, when its new test passes before any fix.
- AC-05: Fix round 1 runs, and a re-review checks its fixes, when only old problems need a fix; an old problem whose fix is still wrong after fix round 2 is a `- F-##:` line in `## Blockers`.
- AC-06: A pre-existing finding outside the unit's scope that no verdict rejects, and that does not end by AC-01, AC-04, or AC-05, ends as `listed, B-###` with its row, when it is Critical or High with confidence `high` or not refuted by its verifier, Medium with confidence `high` and a trigger of normal use, or of serious harm (M-042.AC-04) with confidence `medium` or higher; else it ends as `listed` with no row, in a milestone, a quick, and a `uat` fix review (supersedes M-042.AC-06).
- AC-07: The close commit of the quick removes an open backlog row from `## Backlog`, and its `B-###` from each `Quick:` row, when the fix of an old problem covers that row in full; a row that the fix covers only in part stays, and a row that only the initiative branch holds stays there until the release of the quick offers its removal.
- AC-08: The `changelog:` list of `Q-###.md` has one `Fixed:` entry of its own for each fixed old problem that a user of the project can notice, and none for another one, and the summary names each fixed old problem in one line, when the quick closes.
- AC-09: The fix of an old problem is in a commit on the client branch whose message names the problem in words, with no Specstral ID, when the code is in a client repo (workspace mode).
- AC-10: `docs/commands.md` says which old problems a quick fixes, its limit of 3, and what happens to the others, when a reader opens it.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Each quick with testable code fixes old problems, also one that adds a small feature. The kind of bug is the bug that the quick fixes, or a bug that its review finds in the quick's own change and that gets fixed | The user's choice in batch 1: more old problems are fixed while the file is open | Only bug-fix quicks: a feature quick still only lists them; every quick and any bug: against I-009 D-04 |
| D-02 | The same kind is the same mistake in other code, for example a second command that also crashes on an empty data file | The user's choice in batch 1: the cause and the fix are already understood, so each fix stays small | The same class word of the review: `edge-path` holds very different bugs; the same function: each bug needs its own analysis |
| D-03 | Only an old problem that would get a backlog row by AC-06 is fixed | The user's choice in batch 1: the goal is fewer new rows | Each Medium or higher, or also Low: more work for problems that add no row |
| D-04 | Each fix starts with a test that fails first. With no such test, the problem is not fixed | The user's choice in batch 1: the test proves the old bug, as the first scope sketch of this milestone in I-009 said | Text fixes proven by the re-review's reading: weaker proof, and prompt changes can need paid eval runs |
| D-05 | The review gets no extra search for old problems. The quick fixes only those that the review reports anyway | The user's choice in batch 2: a search can find more than 3, and the rest would become new rows | Ask the reviewer to look for the same mistake in the changed files: a longer review and possible new rows |
| D-06 | Fix round 1 also starts when only old problems need a fix | The user's choice in batch 2: else a fix depends on whether the quick has a bug of its own | Only in a round that runs anyway: after a clean review, old problems still become rows |
| D-07 | When the re-review finds the fix of an old problem wrong, fix round 2 repairs it. If it is still wrong, it is a blocker for the user, as for the quick's own bugs | The user's choice in batch 2: one rule for each fix | Fix round 2 takes the fix back, and the problem gets its row: the work on it is lost |
| D-08 | The close commit removes an open backlog row that the fix covers in full, as a row that the quick takes. A row that it covers in part stays | The user's choice in batch 2: a row must not outlive its fix (`plugin/references/roadmap-match-quick.md`) | Keep the row until the release asks about it: one more question, and an out-of-date row until then |
| D-09 | A fixed old problem that a user can notice gets its own `Fixed:` changelog entry | The user's choice in batch 3: the release notes come from these entries, so a changed behavior is named there | No entry: only the record and the summary name the fix |
| D-10 | The rule also holds in a client repo (workspace mode) | The user's choice in batch 3: I-009 D-04 makes no exception | No fixes there: the backlog of client projects keeps growing from old problems |
| D-11 | When the new test of an old problem passes at once, the problem is listed with no row, also a Critical or High one | The user's choice in batch 3: the test run is newer proof than the finding, and the record says what was tried | A row all the same: a row for a problem that nobody could show |

## Amendments

- D-15: the behavior listing of the three new eval cases (`evals/_fixture/behavior-listing/eval-pre-commit`), a part of the AC tests, makes its work folder in the git dir of the sample project, because the eval sandbox denies the folder of a bare `mktemp -d`. When a step fails, it prints one line that names the step and leaves no listing. No AC and no grader changes.
