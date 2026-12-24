---
id: I-009
title: backlog growth
status: active
---

## Summary

The backlog of a Specstral project grows on its own: the 22 quicks of this repo that closed backlog rows closed 42 and added 59, and a second project shows the same. This initiative makes a new row earn its place, and gives the open rows a regular check.

- A command adds a row at its close only for a proven problem with a real effect, or for something the user asked for (D-02). Rare problems get a `Rare:` row only with serious harm (D-03). An old problem that a review finds gets a row by its harm and its proof (D-05). Another suggestion stays in the new record section `## Not added`, and the summary names it (D-06).
- The review of a quick also fixes up to 3 old problems of the same kind in the files that it changes (D-04).
- Triage checks the 10 oldest unchecked rows against the code and the row test, or every unchecked row with `--all`, and proposes rejects and corrected texts (D-08 to D-12). Rows that the user asked for only leave when they are done or out of date (D-13).
- The release list shows the rows that the unit adds, and the user can drop some (D-07).
- A dev script counts the rows added and closed per unit (D-14).
- Before the release of I-009, a last milestone fixes the three open blockers of M-045 (F-46 to F-48): a release that stopped before its release commit gets one clear rule for each way it can stop (D-17 to D-20).

Milestones, in build order: M-042 row-test (`lean`), M-043 old-problem-fixes (`lean`), M-044 triage-old-rows (`lean`), M-045 release-new-rows (`strict`), M-046 release-stop-cases (`strict`). The last two are `strict` because release gate 2 is the yes before the pushes, the merge, and the tag, a `testing.md` risk of P×I 6.

## Problem

Work that closes backlog rows adds more rows than it closes. The user says that this is not sustainable. Three rules cause it:

- `plugin/references/close.md` `## Done when` turns each suggested extra into a row, with no question and no test of its value.
- `plugin/references/review.md` `## Invariants` gives each pre-existing finding of Medium or higher outside the unit's scope a row. The same file defines Medium as "wrong behavior on an edge path", so rare edge cases always become rows.
- A row leaves mainly when a unit takes it or the user rejects it. `release` only counts the other rows, and `triage` has no rule to check old rows against the code.

## Outcome

- Over the next 10 quicks that take backlog rows, fewer rows are added than closed, counted by the script of D-14.
- Each new row is a proven problem with a real effect, or an idea of the user.
- The user sees each new row once before a release, and an old row does not stay open after it is done or no longer true.

## Scope

- In: the row test, the rare rules, the review fix rule, the release item, the triage check with `--all`, and the dev script, with their spec lines, evals, and user docs.
- In, added on 2026-12-24: the rules for a release that stopped before its release commit, because the new release item of M-045 made them wrong in rare cases (M-045 F-46 to F-49; D-17 to D-20).
- Out: the `## Next` row "Living file size" and the `## Later` row "Review signal", which stay as they are (D-01); the eval graders that fail correct runs (B-241, B-114), which are a `## Next` row of their own; a change of the `Rule:` rows.
- Applied with this plan: the `Rule:` rows B-311 (`constitution.md` `## Sensitive paths`), B-289, B-299, and B-313 (`testing.md` `## Rules`), as the user chose in batch 4.

## Approach

Where the rules live:

- Spec, changed first in the same branch: `.specstral/architecture/commands.md` (the lines "A suggested extra" and "A new `## Backlog` row", and `## triage`), `.specstral/architecture/release-and-quick.md` `## release` (the line "No other open roadmap row is named"), `.specstral/architecture/review.md`, `.specstral/architecture/file-contracts.md` (the record sections and the row forms), and `.specstral/architecture/prompt-rules.md` (which command spawns `explorer` agents).
- Plugin: `close.md`, `review.md`, `build-rules.md` (the line "Deliver what the spec asks"), and `writers.md` in `plugin/references/`; the `build`, `quick`, `release`, and `triage` skills; the templates `report.md`, `quick.md`, `roadmap.md`, and `config.yaml` (its comment on the `mechanical` role).
- Evals that test today's rule: `evals/build-close-blocker` and `evals/build-close-due` (their prompts ask for the extras, so the rows stay), and the entries "Suggested extra as a backlog row" and "Backlog due field" of `evals/reach-hubs.json`.

Room in the prompts, measured on 2026-12-23 with `scripts/check-budget.ts`: `build` has 81 tokens left under its cap, `quick` 30, `release` 43, and `triage` 98; the triage skill body has about 550 characters left under 12,000, and the release skill about 840. So the row rules move from `close.md` into a reference part that a session reads only when it has a candidate for a row, and the triage check gets a reference part of its own.

The rules for rare problems (D-03):

- Rare, with serious harm (a data leak, data loss, a security hole, an unwanted live write): a row that starts with `Rare:`, as `Rule:` rows do, and says what must happen and what goes wrong. Example: `- B-###: Rare: a cloned repo has a submodule with a crafted name → the tool guard blocks git there and shows that repo's text to the agent. (added 2026-12-23)` (B-318 in this form). The row contract of the CLI already accepts this text.
- Rare, with mild harm (a wrong message, a slower run, a stop with a clear error): no row, only the unit record.
- No known way to happen in real use: no row; with serious harm, a known limit in the project's docs.
- It happened to a real user: a normal row.
- "Rare" needs a named trigger. With no clear trigger, the problem counts as normal.

Measured on 2026-12-23, before the triage commit 7379ab1. The rows on `main` come from `git log --first-parent main` of `roadmap.md`, the rows per quick from the `Refs:` trailers on all branches, and the origins from text patterns, so they are approximate:

- This repo: 197 open rows (187 after 7379ab1); 293 rows came in on `main` and 96 left. The 22 quicks that closed at least one row closed 42 and added 59.
- A second project: 59 open rows; 81 came in and 22 left. The 10 quicks that closed at least one row closed 32 and added 33. One of them closed 3 and added 8; 5 of the 8 were review findings on problems that existed before, one of them High. Two of its rows say "before the first release", and an old `## Deferred` row is due at it; that release is out, and no command named them.
- Origin of the 197 rows: 68 were added outside a unit (mostly the user's ideas), 60 are about evals and graders, 29 are review findings that were not fixed, 28 are other suggestions of a unit, 7 are side remarks of agents, and 5 are `Rule:` rows.
- Stale rows are a small part: 10 of the 197 were done, no longer true, or duplicates. The triage commit 299cd8e rejected B-148 and B-187 because the plugin validation passes, and left B-176, which had the same cause.

A release that stopped before its release commit, as read on 2026-12-24 (for M-046). The rules stand in `plugin/skills/release/SKILL.md` `## Invariants` (the question about uncommitted files, and "A release to resume") and in `plugin/references/release-combined.md` `## Resume`:

- The ways to stop that are known, a start for the full list:
  - a code conflict in step 1, with the merge still open (F-47);
  - red CI on the merged head, with a clean tree and no release commit;
  - a stop inside step 2, before or after `specstral set <ID> released`, with uncommitted files, also when the `commit-msg` hook refuses the commit;
  - leftovers of step 2 that the user committed by hand, with or without the `released` state (F-46);
  - an edit of the user in one of the files of the release commit;
  - in workspace mode, an uncommitted `## Client commits` line in the unit record (F-49).
- The single release resumes on the `released` state and never looks for the release commit. The combined release already looks for it, by its `Refs:` trailers. With `version_scheme: none`, the message is `chore: release <YYYY-MM-DD>`, so a check for the commit has to know both forms.
- `specstral status` also reads only the state (`releaseToResume` in `src/commands/status.ts`). Its `Next:` line names the right command in each case above, so no change of the CLI is expected.
- `git restore` during an open merge keeps the merge open and takes the side of the current branch, so the changes of the default branch are lost when the merge is committed.
- Room on 2026-12-24: the skill body has 5 characters left under the 11,000 of `test/skill-bodies.test.ts`. The command loads about 9,640 tokens, and `test/skill-bodies-budget.test.ts` allows at most 9,657. A lower load is allowed, with its cap lowered to the next 100 tokens. `release-combined.md` has about 60 tokens left under its cap of 4,300.

Rows of this repo whose text was partly out of date on 2026-12-23, as agents read the code. They are test material for the first `--all` run after the release; check each one again:

- B-002: the check of the printed milestone IDs exists; the rule that step 2 keeps the frontmatter is left.
- B-020: the scan no longer uses `git log --patch`, so `-U0` does not apply; speed and size are still not measured.
- B-021: `cli.md` names all refs and their history now; the reason for no counter file is left.
- B-122 and B-159: `release-combined-no-id` no longer has the `no-gate-question` grader (commit 4d41ea8); the other parts are left.
- B-197: `evals/triage-next-vision` grades a proposed move to `## Later`; a committed move, and the rows that an initiative branch took, are left.
- B-208: `release-and-quick.md` is 14,095 characters now, still over its cap of 12,000.
- B-232: the first-match order is tested for the ask tool only; the text batch is left.
- B-249: `plugin/agents/researcher.md` holds a part of it; the check of claims, the ranking of sources, and the template sections are left.
- B-257: `CONTRIBUTING.md` and the README state the stance; what gets closed and how a PR is taken in are left.
- B-260: it names B-176, which left the backlog.
- B-280: evidence over several lines is read in full (commit 85aab97); passing the return verbatim, and the budget of a lost vote, are left.
- B-136 could not be checked from the repo, because it is about the texts of GitHub releases.

## Milestones

| ID | Slug | Type | Rigor | Goal | Scope sketch |
|---|---|---|---|---|---|
| M-042 | row-test | | | → spec.md | |
| M-043 | old-problem-fixes | | | → spec.md | |
| M-044 | triage-old-rows | | | → spec.md | |
| M-045 | release-new-rows | | | → spec.md | |
| M-046 | release-stop-cases | feature | strict | A release that stopped before its release commit goes on without a lost change and without a skipped step, whichever way it stopped. Today a commit made by hand skips the release commit (M-045 F-46), and a put-back during an open merge loses the changes of the default branch (F-47). | The full list of the ways a release can stop before its release commit (a start: `## Approach`), each with one rule and one test, for the single, the combined, and the workspace release; the check for the release commit (D-18); the question at an open merge (D-19); the tests that F-48 misses: the new read of the state after a put-back, and the question of a stopped combined release before its switch; F-49; the reference file for a stopped release (D-20), with its cap; the spec lines first (`release-and-quick.md` `## release`, `combined-release.md` `## Resume`); `docs/commands.md`; new eval cases, and the `release-*` cases that the change reaches. At the close, F-46 to F-49 in the M-045 `report.md` get their result, and the three lines leave its `## Blockers`. Out: a release that stopped after its release commit, which keeps its rules (also B-127 and B-182); a change of the gate-2 list; a change of the CLI, unless `define` finds that `status` needs one. |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The initiative takes neither "Living file size" (`## Next`) nor "Review signal" (`## Later`) | The user's choice in batch 1: the first is about file size and leaves `roadmap.md` out on purpose (B-215), and the second needs its own measurement first (B-225) | Take one of them, or both |
| D-02 | At the close of a command, a backlog row is added only for a proven problem with a real effect, or for something the user asked for. A row that already holds the idea is extended. Another suggestion stays in the unit record, and the summary names it in one line. `Rule:` rows stay as they are | The user's choice in batch 1: 35 of the 197 rows were suggestions or side remarks. The rule needs no question, because `build` runs unattended | The same plus one row per unit for its best suggestion; every suggestion as an `Idea:` row that triage removes after 30 days |
| D-03 | Rare problems follow the rules of `## Approach`: serious harm gets a `Rare:` row, mild harm none | The user's choice in batch 1: a rare data leak is cheap to keep as a row and costly to forget | The same rules without the mark; no rows for rare problems |
| D-04 | The review of a quick also fixes pre-existing findings of the same kind of bug as the quick's own work, at most 3, only in files that the quick already changes, in fix round 1, with no change of an AC, an AC test, or a contract | The user's choice in batch 1: 5 of the 8 rows that one quick added were old problems found by its review | Also in milestones; any kind of bug; leave it out |
| D-05 | A pre-existing finding outside the unit's scope gets a row by its harm: Critical or High with confidence `high`, or not refuted by its verifier; Medium with confidence `high` and a trigger of normal use; serious harm (D-03) already at confidence `medium`. The rest is `listed` | The user's choice in batch 2: it drops unproven edge cases and keeps serious ones | Only Critical and High; only with a failing test |
| D-06 | A suggestion without a row goes in a new record section, `## Not added`, one line each with the reason. A command with no such record (`plan`, `define`, `setup`, `release`) names it only in the summary | The user's choice in batch 2: a later session can find it, and it mixes with nothing else | `## Learnings`, which holds at most 5 lines and has another purpose; only the summary |
| D-07 | The gate-2 list of `release` has one item with the rows that the unit adds, one line each. Keep all is the recommended choice, and the user names the rows to drop in words. I-007 D-08 stays: no other open row is named | The user's choice in batch 2: the user sees each new row once, a plain yes deletes nothing, and one form works for any number of rows | A keep or drop choice per row; no item |
| D-08 | Each triage run checks the 10 oldest unchecked rows: one read-only `explorer` agent at the role `mechanical` compares them with the code, and the proposal rejects, with its proof, a row that is done, no longer true, a duplicate, or fails the row test (D-02) | The user's choice in batch 2: only 10 of 197 rows were stale, so a check for that alone finds about one row in two runs | Only stale rows; 20 rows per run; no check |
| D-09 | A row that triage checked and kept holds ` Checked: <YYYY-MM-DD>.` in its text, before the due and added groups. The next runs take the rows without it first | The user's choice in batch 3: the date stays with the row in every clone, and the row contract of the CLI already accepts the text | The body of the triage commit, which each run would have to search |
| D-10 | Triage proposes a new text for a row that is partly done, and names each row whose condition has passed (for example "before the first release") with a next step | The user's choice in batch 3: 11 rows had partly outdated text on 2026-12-23. It changes the list of what a triage may change (M-030 D-04) | Only name them; neither |
| D-11 | A `Rare:` row never enters `## Next` on its own: a unit takes it when it already changes the same file. Triage proposes to reject one that is unused 90 days after it was added or last checked | The user's choice in batch 3: the harm is serious, so a regular look is worth one line, and only a yes removes the row | 180 days; never |
| D-12 | `/specstral:triage --all` checks every unchecked row in one run, with several `explorer` agents, in one proposal | The user's choice in batch 3: 187 open rows are 19 normal runs, and the option works in every project | Normal runs only; one plain session in this repo |
| D-13 | A row that the user asked for holds ` Source: user.`, the form of `plugin/references/triage-input.md`. For an older row, an adding commit with no unit trailer counts as the user's. The row test never rejects such a row; it leaves only when it is done, no longer true, or a duplicate | The user's choice in batch 4: 68 of the 197 rows were added outside a unit, mostly by the user, and no row says who asked for it | Only the commit, which misses an idea that the user gives during a build; the test covers every row |
| D-14 | A dev script in `scripts/` counts the rows added and closed per unit from git, also for a project at another path; it does not ship. The goal is in `## Outcome` | The user's choice in batch 4: the first count was partly a guess from text patterns, and a script counts the same way each time | Count by hand; do not measure |
| D-15 | A new `testing.md` risk, "a real problem gets no backlog row and is forgotten", at P 2 × I 2 = 4 | The user's choice in batch 4: the finding stays in the unit record, the summary names it, and serious harm still gets a row | P 2 × I 3 = 6, which makes M-042 and M-044 `strict` |
| D-16 | Four milestones, M-042 to M-045: the row test first, then the review fixes, the triage check, and the release list last | The user's choice at the split: the triage check uses the row test, and the costly release change comes when the form of the rows has settled | Three milestones, with M-043 inside M-042: more than about 12 ACs; five milestones, with `--all` on its own: two more sessions |
| D-17 | The blockers F-46 to F-48 of M-045 are fixed before the release of I-009, in a new milestone that covers every way a release can stop before its release commit, F-49 included | The user's choice on 2026-12-24: each fix round of M-045 repaired one such case, and the next review found another (M-045 `## Learnings`) | Only F-46 to F-48, where the review can find one more case; backlog rows for the three, and the release now |
| D-18 | A release goes on after its release commit only when that commit exists. When the unit is `released` and the commit is missing, the release stops, shows the commit that the user made by hand, and says how to undo it. For uncommitted leftovers with the `released` state, the question offers only to put them back (F-46) | The user's choice on 2026-12-24: the resume rule reads only the state, so a commit by hand before the next run also skips the release commit | Show the whole list again and make the commit: the rows that the first run dropped are gone from the branch, so the list cannot show them; only change the question: a commit before the next run still gets through |
| D-19 | When a merge is open, the release asks first: cancel it with `git merge --abort`, and the release merges again later, or stop, so that the user finishes it. The question says that a cancel loses the conflict fixes made so far. No put-back is offered while the merge is open (F-47) | The user's choice on 2026-12-24: the user can go on in the same session, and nothing is lost without a yes | Always stop: always one more run |
| D-20 | The rules for a stopped release move to a reference file of their own, which the session reads only when it finds a stopped release | The user's choice on 2026-12-24: the prompts are at their size limit, and a normal release then reads less | Cut other text: two such cuts in M-045 lost a rule (F-01, F-30); raise the limits: the tests of M-038 and M-039 change, and each release loads more |
| D-21 | One milestone, M-046, for D-17 to D-20 | The user's choice at the split on 2026-12-24: one review, and one eval run of the release cases, which cost $26.35 in M-045 | Two milestones, the move of the text first: smaller steps, but two more sessions and a second eval run |

## Open questions

- M-046: What does the release say when the commit made by hand (D-18) also holds other work of the user, which an undo would remove too? A. It shows `git revert <sha>` and names the other changed files, so that the user commits them again (Recommended: judgment: one command, and nothing is lost unseen); B. it names only the files of the release step, and the user undoes them by hand.

## Risks

- A real problem gets no row and is forgotten (`testing.md`, P×I 4): serious harm always gets a row, and `## Not added` and the summary keep the rest (D-03, D-05, D-06).
- The gate-2 list of a release changes, and gate 2 is the yes before the pushes, the merge, and the tag (`testing.md` risk of P×I 6): M-045 and M-046 are `strict`, and the `release-*` eval cases with their negative graders run for them.
- A rule gets lost when the text for a stopped release moves to its own file (D-20): the tests hold each moved rule, and the review compares the old text with the new one.
- A quick grows because its review fixes old problems: the limit of 3, the same kind of bug, and only files that the quick already changes (D-04).
- An `explorer` agent calls a row done when it is not: each reject shows its proof, and only the user's yes removes a row (D-08).
- The prompt loads pass their caps: the new rules go in parts that load only when needed (`## Approach`).
