---
id: M-044
changelog:
  - "Added: each `/specstral:triage` run checks up to 10 old backlog rows against the code. It proposes to remove a row that is done, no longer true, a duplicate, or without a real effect, each with its proof, and to correct a row that is partly out of date. Nothing changes without your yes."
  - "Added: `/specstral:triage --all` checks every backlog row that needs a check, in one proposal."
  - "Added: `specstral backlog [--all]` lists the backlog rows that need a check, and marks the ones that are yours or already planned."
  - "Changed: a backlog row that a triage checked and kept ends with `Checked: <date>.`, and it is checked again after 90 days."
  - "Changed: `/specstral:triage` proposes to move the rows of other `roadmap.md` sections, such as `## Deferred`, to `## Backlog`."
  - "Changed: a `Rare:` backlog row gets no `## Next` row of its own. It joins other work on the same file, and a triage proposes to remove one that nobody used for 90 days, unless it is yours or planned."
---

## Summary

`/specstral:triage` now checks old backlog rows against the code of the default branch. The new read-only verb `specstral backlog [--all]` picks the rows and marks the protected ones. One `explorer` agent (role `mechanical`) reads them, and a second one (role `lean`) reads again each row that seems done. The rules live in the new part `plugin/references/triage-check.md`, which a run reads only when it needs it: rows to check, `Rare:` rows, rows of other sections, or `--all`.

- Decided during the build: D-10 (which evals), D-11 (old cases hold today's date), D-12 (the return lines of the agents), D-13 (the check wins over the vision rule), D-14 (the date of a merged row), D-15 (where `--all` counts as the option).
- No open blocker. All 36 `triage-*` cases ran on the final text: 32 at 1.00, 3 between 0.89 and 0.92, and one at 0.75, which has 1.00 in 3 new runs. Each failed grader failed a correct run (B-297). Cost: $27.65.
- Not run yet: `--all` on a long list. The largest one had 12 rows. The first real run is a manual action after the release of I-009.
- Room for M-045: `release` 9,654 tokens of 9,700. The triage skill body has 4 characters left under its tested 11,000, and `triage-check.md` has none, so a new triage rule needs an equal cut or a part of its own. `build` is at 17,314 of a tested limit below 17,320.
- For M-045: `src/backlog.ts` now reads rows from any git ref (`backlogRows(doc)`), which can list the rows that a unit adds.

## Checklist

- [x] AC-01: `specstral backlog` prints the rows to check, in order, at most 10, from the default branch
- [x] AC-02: the marks `user`, `named`, and `unused` of a line
- [x] AC-03: the proposal names each checked row one time, with its result and its proof
- [x] AC-04: ` Checked: <today>.` on each checked row that stays
- [x] AC-05: no reject of a `user` or `named` row for no real effect or as rare and unused
- [x] AC-06: a second read keeps a row that is still partly open on the default branch
- [x] AC-07: a new text as the words that leave and the words that come, and passed conditions with a next step
- [x] AC-08: no `## Next` row of only `Rare:` rows
- [x] AC-09: `--all` shows one proposal for all unchecked rows, with no new order
- [x] AC-10: `--all` with an input stops and names the two runs
- [x] AC-11: the rows of other sections move to `## Backlog`
- [x] AC-12: the commit body names each row, and a no changes nothing
- [x] review (lean: `combined`, `agent instructions`, `documentation quality`; no `security`: no sensitive path; 32 findings: 30 fixed in two fix rounds, 1 fixed in the close commit, 1 rejected; the last re-review closed each one and found nothing new)
- [x] verify (session, at f071e14: `npm run check` exit 0, 1,380 tests, prompt lint 0 errors, bundle current; `specstral check M-044` 0 errors; CI green on PR #61; evals `eval-results/m044`, $27.65 of the $40 cap: 3 rounds. Round 1, before the fixes: 6 cases, 5 at 1.00, `triage-all` at 0.80 (F-01). Round 2, on 58719a9: 35 cases, 34 at 1.00, `triage-merge` 0.92. Round 3, on the final text: 36 cases, the 7 new ones at 1.00; `triage-no-roadmap` 0.75, then 1.00 in 3 runs; `triage-ask` 0.89, `triage-no-ask` 0.90, `triage-yes` 0.92: one wrong grader each, added to B-297. `specstral backlog` on this repo: 0.27 s, 181 rows to check. Manual check: the eval runs ran `triage` with `claude` on fresh sample projects, also in workspace mode; the proposal, the summary, and the commit message of the last `triage-all` run and the summary of `triage-check` were read. Checked by reading only: a merge of checked rows (F-06, F-09, F-31, F-32), a protected row against the vision (F-02), a taken or waiting duplicate (F-03, F-05), and the exclude of a secret file that only another branch tracks (F-07))

## AC tests

- 0e593ba: npm test → 18 failing in `test/backlog-rows-to-check.test.ts`: the verb `specstral backlog` does not exist (AC-01, AC-02). Two more failures come from the waiting spec lines, which name `plugin/references/triage-check.md` before it exists. Eval cases, free graders on the scaffold state, no paid run: `triage-check` (AC-03 to AC-05, AC-07, AC-12) 13 of 18 red, `triage-check-branch` (AC-06) 7 of 10, `triage-all` (AC-04, AC-05, AC-07, AC-09, AC-11, AC-12) 12 of 15, `triage-all-input` (AC-10) 2 of 10, `triage-rare-deferred` (AC-03, AC-08, AC-11, AC-12) 8 of 12, `triage-no` (AC-12) 2 of 9. Green by design: the negative graders, and the test that `check` accepts the ` Checked:` text (AC-04)

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | High | high | no | checker | plugin/references/triage-check.md:13 | wrong-result: the second read looks for more than the row asks. In the first run of `triage-all` (0.80), it found a crash on a zero-byte file, which the done row B-002 does not name, and the proposal rewrote the row to that crash in place of the reject | fixed in 58719a9 |
| F-02 | Medium | high | no | agent instructions | plugin/references/triage-check.md:32 | prompt-contradiction: the vision rule rejects a protected row that goes against the vision, and the check says that it stays (AC-05; also found by documentation quality in docs/commands.md:50) | fixed in 58719a9 |
| F-03 | Medium | high | no | agent instructions | plugin/references/triage-check.md:33 | prompt-contradiction: the duplicate rule can reject a row that is not due yet, or that the initiative branch took (also found by correctness) | fixed in 58719a9 |
| F-04 | Medium | high | no | agent instructions | plugin/references/triage-check.md:30 | prompt-ambiguity: a row called the same as another one, but that is the one that stays, has no place in the proposal, and its next result is never found (AC-03, AC-07; also found by correctness) | fixed in 58719a9 |
| F-05 | Medium | high | yes | agent instructions | plugin/skills/triage/SKILL.md:48 | prompt-contradiction: a reject takes an ID out of a `## Next` or `## Later` row that the initiative branch took, which step 4 keeps as it is | fixed in 58719a9 |
| F-06 | Medium | high | no | spec/intent | plugin/references/triage-merge.md:12 | ac-not-met: a checked row that stays as the kept row of a merge gets no date when the other row was not checked (AC-04) | fixed in 58719a9 |
| F-07 | Medium | medium | no | agent instructions | plugin/references/triage-check.md:15 | unsafe-instruction: the search of another branch leaves out no secret file that only that branch tracks | fixed in 58719a9 |
| F-08 | Medium | medium | no | agent instructions | plugin/references/triage-check.md:31 | prompt-ambiguity: no rule covers a row that the first read calls done when the second read fails twice | fixed in 58719a9 |
| F-09 | Medium | medium | no | agent instructions | plugin/references/triage-check.md:34 | prompt-ambiguity: it is not said where a checked row stands that the same proposal merges | fixed in 58719a9 |
| F-10 | Medium | medium | no | agent instructions | plugin/references/triage-check.md:36 | prompt-ambiguity: it is not said whether an initiative row of only `Rare:` rows is deleted or moves to `## Later` | fixed in 58719a9 |
| F-11 | Medium | medium | no | agent instructions | plugin/references/triage-check.md:41 | prompt-contradiction: the parts of an `--all` proposal leave out the waiting, taken, and `rotate` lines | fixed in 58719a9 |
| F-12 | Medium | medium | no | agent instructions | plugin/skills/triage/SKILL.md:39 | prompt-ambiguity: typed text that holds `--all` as a part of an idea can be taken as the option | fixed in 58719a9 |
| F-13 | Low | high | no | agent instructions | plugin/references/triage-ask.md:13 | prompt-contradiction: after an `--all` run with no way to ask, the summary names the wrong command to run again | fixed in 58719a9 |
| F-14 | Low | medium | no | agent instructions | plugin/references/triage-check.md:17 | prompt-ambiguity: a row with a passed condition and a done part returns only the condition | fixed in 58719a9 |
| F-15 | Low | medium | no | agent instructions | plugin/references/triage-check.md:23 | prompt-ambiguity: the return line has no exact form for a partly done row, and no source for a row with no real effect | fixed in 58719a9 |
| F-16 | Low | medium | no | agent instructions | plugin/references/triage-check.md:15 | prompt-ambiguity: the lookup of the client default branch has no `-C`, names nobody who runs it, and has no check of the name | fixed in 58719a9 |
| F-17 | Low | medium | no | agent instructions | plugin/references/triage-check.md:33 | prompt-ambiguity: for a row that the CLI does not print, the rule misses the `user` mark of a row with no known origin | fixed in 58719a9 |
| F-18 | Low | medium | no | agent instructions | plugin/references/agents.md:12 | prompt-contradiction: the required spawns leave out those of `triage-check.md`, so a check of one row reads as optional | fixed in 58719a9 |
| F-19 | Low | low | no | correctness | plugin/references/triage-check.md:35 | edge-path: a row that no agent checked gets a date when the user keeps it in words | fixed in 58719a9 |
| F-20 | Low | medium | no | test quality | plugin/references/triage-check.md:15 | missing-ac-test: no eval case checks old rows in workspace mode, which the scope names | fixed in 58719a9 |
| F-21 | Low | high | no | simplicity | src/ids.ts:152 | naming: two exported functions named `backlogIds` with two meanings | fixed in 58719a9 |
| F-22 | Low | high | no | documentation quality | docs/commands.md:48 | doc-missing: nothing says that the check reads the client repo in workspace mode | fixed in 58719a9 |
| F-23 | Low | high | no | documentation quality | docs/commands.md:53 | doc-missing: nothing says that `--all` proposes no merge, uses no vision rule, and asks nothing before its proposal | fixed in 58719a9 |
| F-24 | Low | medium | no | documentation quality | README.md:113 | doc-missing: the cost note does not name the agents of a triage | fixed in 58719a9 |
| F-25 | Low | high | no | documentation quality | docs/commands.md:54 | doc-missing: a moved row keeps its due field, and a taken row is not moved | fixed in 58719a9 |
| F-26 | Low | high | no | documentation quality | docs/commands.md:24 | doc-missing: the list of what a merged row keeps leaves out its `Checked:` date | fixed in 58719a9 |
| F-27 | Low | medium | no | agent instructions | .specstral/architecture/commands.md:64 | constitution-break: the contract still says that a triage reads three sections (also found by spec/intent) | fixed in the close commit |
| F-28 | Low | medium | no | documentation quality | .specstral/config.yaml:41 | doc-missing: the role comments of this repo do not name the triage check | rejected: `setup` is the writer of `config.yaml` (`plugin/references/writers.md`), and its rerun writes the new comments (`.specstral/architecture/project-files.md` `## config.yaml`) |
| F-29 | Medium | high | no | correctness | plugin/references/triage-check.md:34 | wrong-result: a row that was checked in the last 90 days counts as `user`, so of two rows that are the same, the user's own idea can be the one that leaves (from the fix of F-17) | fixed in f071e14 |
| F-30 | Medium | medium | no | spec/intent | plugin/skills/triage/SKILL.md:38 | ac-not-met: `--all` after an input, as in `#12 --all`, is read as a part of the idea, so the triage does not stop (AC-10; from the fix of F-12) | fixed in f071e14 |
| F-31 | Medium | medium | no | agent instructions | plugin/references/triage-check.md:33 | prompt-contradiction: the rule of the protected rows forbids their merge, and the rule of the merged rows allows it (from the fix of F-09) | fixed in f071e14 |
| F-32 | Medium | medium | no | spec/intent | plugin/references/triage-check.md:27 | ac-not-met: the `Merge` line of a checked row does not show the words that leave, the proof, or the passed condition (AC-07; from the fix of F-09) | fixed in f071e14 |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-10 | The eval run of M-044 covers all `triage-*` cases, the old and the new ones, one run each, 3 for a case under 0.8, at a cap of $40. It departs from the smoke rule of `testing.md` (the reached and the core cases) | The user's choice: the full reach and the core cases run again before the release of I-009, as in M-042 D-10 and M-043 D-14 | $20 for the closest cases only; $80 with the core cases |
| D-11 | The rows of the old `triage-*` cases hold ` Checked: <today>.`, except in `triage-no`, so their runs have no row to check | These cases test the order, the merges, and the inputs; a check of their invented rows would add rejects that they do not expect, and the cost of an agent | Change each grader to accept any result of a check |
| D-12 | The agents of the check return the `fact:` and `unknown:` lines that `plugin/agents/explorer.md` has already, with the row ID as the group | `explorer.md` has almost no room under its tested size, and the return shape of `agents.md` holds as it is | A third return format in `explorer.md` |
| D-13 | In the run that checks a protected row, the check wins over the vision rule: the row stays, and the proposal names the vision line that it would make false, so that the user can reject it in words. In other runs, the vision rule stays as it is | AC-05 allows no other reject of a checked protected row, and the user still sees the conflict | A new reject reason for these rows: it changes AC-05; no vision rule for any protected row: it changes Q-035 |
| D-14 | A merged row holds the date of its kept row: today when this run checked that row, else its own older date, else none | AC-04 asks for the date on each checked row that stays | No date when one of the merged rows has none: it breaks AC-04 |
| D-15 | `--all` is the option as the first word of the argument, and also as the last word after an issue, a URL, or a file. In other text, it is a part of the idea | AC-10 names no position, and an idea such as "add an --all flag to list" must stay an input | Only the first word: `#12 --all` starts a run that the user did not ask for; any position: such an idea can never be an input |

## Not added

- `specstral backlog B-012`, which prints the marks of one named row: a git command gives the same answer, and no result is wrong without it.
- Eval cases for a merge of checked rows, a protected row against the vision, and a duplicate that waits or is taken: missing tests with no bug behind them.

## Learnings

- An eval of a new prompt before its review pays: the first `triage-all` run found the most serious defect (F-01), which three reviewers did not see.
- A rule that says "look for an open part" needs its limit in the same sentence. Without it, a strong model finds a new problem and calls it a part of the old one.
- 4 of the 32 findings came from sentences of the first fix round. A fix that joins two rules needs a line that says which one wins.
- Old eval cases stay stable when a fixture script gives them the state in which the new behavior does nothing (D-11).
