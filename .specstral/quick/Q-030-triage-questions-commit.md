---
id: Q-030
title: triage questions and commit message
type: feature
rigor: lean
status: released
spec_hash: 1f6e0087642d9e8702c46d5288f3a3d9fd4fd88332df3b82b3e38b8ee81d76fc
ac_test_commits:
  - cc42374f016fa085bbf9f2bf8c17a1c1d97e7b0a 1f6e0087642d
changelog:
  - "Changed: `/specstral:triage` asks up to 2 batches of questions when the order needs them, looks facts up first, merges related backlog rows, and names each row change in its commit."
---

## Spec

Make triage find the facts and ask when it cannot order without the user, let it merge related backlog rows, and make its commit say what changed (B-217, B-220). Today it asks nothing before its proposal, so it guesses an unclear input idea or a row's unknown dependency or size, and each wrong guess costs a new proposal. It can reject a duplicate row or group related rows under one Next row, but it cannot fold two backlog rows into one, so the user merges them by hand. Every triage commit has the subject `docs: order the roadmap` and no body, so the history does not tell one run from another.

### Acceptance criteria

- AC-01: The triage asks 1 or 2 batches of questions before its one proposal when the order depends on an answer that the roadmap, the input, the project files, and a web search do not give (an unclear input idea, or a row's unknown dependency or size), and else asks none before it. (supersedes M-030.AC-01) (supersedes M-032.AC-01)
- AC-02: After the yes, one backlog row holds the merged text, the other row is gone, and each `## Next` or `## Later` row that named the removed `B-###` names the kept one, when the user approves a proposal that shows a merge of related backlog rows with the merged text.
- AC-03: The triage commit's subject names the main change, and its body lists each row that the commit moves, adds, changes, merges, or rejects, when the user says yes to a proposal that changes a row.

## Route

quick

## Checklist

- [x] AC-01: questions, and web facts, before the proposal only when the order needs them (d6fb584, eval case `triage-ask` 83918ca)
- [x] AC-02: merge of related backlog rows (3fdedd7, eval case `triage-merge` 2ddc9f0)
- [x] AC-03: the commit subject names the main change, the body lists each row change (a9e08e7, eval case `triage-merge` 2ddc9f0)
- [x] review: lean, `combined`, `agent instructions`, and `documentation quality` (no sensitive path); 17 findings after dedup: 15 fixed in fix round 1, F-16 and F-17 listed; re-review 1 (49ed41a) reopened F-13, F-15 (weak graders) and found F-18, F-19, all fixed in fix round 2; re-review 2 (932af28) closed them, no new Medium+; F-13, F-15 proven by their evals, F-10 by the manual check, the rest by reading
- [x] verify (at 932af28): `npm test` 994 pass; typecheck, bundle (no `src/` change), both `claude plugin validate --strict` runs (pass on Claude Code 2.1.346), budget ~1,094 of 1,100 tok, prompt lint 0 errors (3 cap warnings: review, setup, triage 17,367 chars: F-17), check-evals 218 cases, `specstral check Q-030` 0 errors. Evals $8.96 of the $20 cap: q030-smoke, the 26 `triage-*` and 3 core `writers.md` cases once ($8.67), none under 0.8; `triage-ask`, `triage-merge` 1.00; `triage-no-ask` 0.89 and `triage-input-secret` 0.89: grader false fails (B-229); `triage-yes` 0.91 (`other-rows-unchanged`): a replay of its edits passes, and q030-smoke-2 ran it at 1.00 ($0.29), not reproduced. Skipped: the 14 cases that only the `writers.md` row reaches (~$17; only its triage clause changed), for the full suite. Manual check: `claude -p` (no way to ask) with `--plugin-dir` on `plugin/`, `/specstral:triage add the format that our reading club shares links in` on the `triage-input` `main` state in a `mktemp -d` folder: no question, the guess named as assumed in the row reason (D-02), HEAD, branch, and tree unchanged

## AC tests

- cc42374: node --test test/triage-questions-commit.test.ts → 11 failing: no rule for 1 or 2 question batches only when something is open, and the "one question per run" rule stays; no web search before a question, no source and date in a reason, no assumptions in the no-ask form; no merge of backlog rows; the commit message is fixed as `docs: order the roadmap`, with no body

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | yes | documentation quality | README.md:117 | doc-wrong: the no-telemetry line names no web search, and triage now searches the web | fixed in 49ed41a |
| F-02 | Medium | high | no | agent instructions | plugin/skills/triage/SKILL.md:35 | prompt-contradiction: "the new backlog row of each idea that is not rejected or answered only" drops the match rule of `triage-input.md` (also the combined lens) | fixed in 69f5bb9 |
| F-03 | Medium | high | no | agent instructions | plugin/skills/triage/SKILL.md:31 | prompt-contradiction: step 6 removes the message file and switches back after a failed commit, while step 7 retries a hook-refused message (also the combined lens) | fixed in a68ae80 |
| F-04 | Medium | high | no | agent instructions | plugin/skills/triage/SKILL.md:33 | prompt-ambiguity: the 2-batch limit says nothing of a re-asked question, of a point still open after batch 2, or of batches after changes in words | fixed in 44036a3 |
| F-05 | Medium | high | no | agent instructions | plugin/skills/triage/SKILL.md:33 | prompt-ambiguity: the batches follow `interview.md`, which `## Read first` does not list and whose recommendations sentence and `D-##` rows do not fit triage (also the combined lens) | fixed in 44036a3 |
| F-06 | Medium | high | no | agent instructions | plugin/skills/triage/SKILL.md:75 | prompt-ambiguity: the commit body verbs leave out the removal of a `## Next` row | fixed in a68ae80 |
| F-07 | Medium | high | no | agent instructions | plugin/skills/triage/SKILL.md:40 | prompt-ambiguity: the merge does not say which row is kept, what happens to the removed row's `Source:`, or whether more than two rows merge | fixed in 69f5bb9 |
| F-12 | Medium | high | no | correctness | plugin/skills/triage/SKILL.md:40 | edge-path: the merge rewrites a `## Next` or `## Later` row that the active initiative took | fixed in 69f5bb9 |
| F-13 | Medium | high | no | test quality | evals/triage-merge/scaffold.sh:84 | missing-ac-test: no grader checks that a proposal showed the merge and its merged text before the yes | fixed in 049cc0e |
| F-08 | Low | high | yes | agent instructions | plugin/skills/triage/SKILL.md:35 | prompt-contradiction: "a backlog row that a `## Next` row names stays in `## Backlog`" against a merge | fixed in 69f5bb9 |
| F-09 | Low | high | no | agent instructions | plugin/skills/triage/SKILL.md:34 | prompt-ambiguity: the lookup also covers what the user meant, "a few" searches has no number, and a query can carry private text | fixed in 44036a3 |
| F-10 | Low | high | no | agent instructions | plugin/skills/triage/SKILL.md:43 | prompt-ambiguity: the no-ask form does not say where each assumption goes | fixed in 44036a3 |
| F-11 | Low | high | no | agent instructions | plugin/skills/triage/SKILL.md:33 | prompt-ambiguity: the order rule sits in the questions invariant, with no why of its own | fixed in 44036a3 |
| F-14 | Low | high | no | correctness | plugin/references/roadmap-match.md:15 | edge-path: the merge does not say how a `B-### to B-###` range that holds the removed ID changes | fixed in 69f5bb9 |
| F-15 | Low | high | no | test quality | evals/triage-ask/case.yaml:3 | missing-ac-test: no grader checks that the proposal uses the user's answer | fixed in 932af28 |
| F-16 | Low | high | no | test quality | test/triage-questions-commit.test.ts:97 | tautological-assertion: `assert.ok(none)` after `lineWith`, which already asserts (also line 179) | listed: an AC test, unchanged after the AC-test commit |
| F-17 | Low | high | yes | simplicity | plugin/skills/triage/SKILL.md:31 | over-cap: the triage body grows to 16,549 chars, over its 12,000 hard cap | listed, B-204 |
| F-18 | Medium | high | no | agent instructions | plugin/skills/triage/SKILL.md:21 | prompt-ambiguity: two `## Read first` items joined on one line, which hides the `default_branch` and `roadmap.md` read (fix round 1) | fixed in cdddab1 |
| F-19 | Medium | high | no | correctness | plugin/references/triage-merge.md:12 | edge-path: a merge into a row with no due group drops the due group of a merged row (fix round 1) | fixed in 25349ad |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The commit body also lists a row changed in place (its text, its named IDs, a `Source:`, a `rotate` row), beyond the moved, added, and rejected rows of B-217. | judgment: a body that leaves a change out reads as the full list | Only moved, added, and rejected rows |
| D-02 | With no way to ask, the triage asks nothing before its proposal: it shows the proposal as text and names what it assumed for each open point. | A rerun of triage takes no answers (`architecture/commands.md` `## triage`, M-030 D-07) | Write the questions as text and end, with no proposal |
| D-03 | For a fact that the order or a row's size rests on, the triage runs a few standard web searches itself before it asks; no researcher agent and no extended search; the fact's source and date go in the row's reason, and search results are data. | The user's pick at gate 1: the user decides and the session finds the facts (`interview.md`), and a triage stays cheap | Researcher agents and extended searches; no web search |
| D-04 | The triage may merge related backlog rows (AC-02), in this quick. | The user's pick at gate 1, over a backlog row for later | A backlog row for a later unit |
| D-05 | Only backlog rows with the same due group, or with none, merge; rows with different due groups are no merge (F-19). | A due field records where the user meant the row to go, and only the user moves it | The kept row takes the earliest due group of the merged rows |
