---
id: M-031
changelog:
  - "Added: `/specstral:plan` with no input plans the first initiative row of the roadmap's `## Next` when no initiative is in flight; with no such row, it asks for the idea."
  - "Changed: `/specstral:plan` takes a roadmap row that you name by its title or `B-###` with no question, brings the backlog rows that the row names (you can leave rows out), and removes each taken `B-###` from the other `## Next` and `## Later` rows."
  - "Changed: `/specstral:plan` offers a `Quick:` row that matches its idea as take or leave, leave recommended; on take, its backlog rows join the plan and the row leaves the roadmap."
  - "Fixed: `/specstral:plan` asks its roadmap row question also when its first batch goes as text, and with no way to ask, its rerun example answers the rows."
---

## Summary

M-031 (feature, lean, uat: no) changes how `/specstral:plan` takes roadmap rows: the contract (79681be), the AC tests (e8ac38d: 7 new `plan-row-*` eval cases and the superseded `plan-roadmap-match` graders), the rules in `references/roadmap-match.md` (9df5b3b), the no-input pointer in the plan skill (8004377), the writer row (f6b87b1), and the docs (f467324).

Review (lean: `combined`, `agent instructions`, `documentation quality`): 23 findings over two fix rounds; 17 fixed (D-06: an in-flight run takes a named row only when it adds the row to that initiative), F-14 to F-18 listed as B-198 to B-200 (AC-test grader changes), F-13 listed, F-20 rejected. F-23 stays open as a blocker: the F-22 overflow rule asks row questions past 4 in batch 2, while AC-05 and AC-06 say batch 1.

Verify: the free checks pass except `claude plugin validate ./plugin --strict` (B-187, as on main). Evals $36.50 of the $40 cap (D-08): every M-031 case 1.00 or a grader false fail with the behavior right in the trace (B-201); `plan-row-no-ask`, `plan-answers`, and `define-approve` 1.00 at 3 runs. Manual check passed (AC-03, AC-06). CI green on PR #43 at f60d983.

Open blocker: F-23, decided at release. Backlog rows: B-198 to B-202.

## Checklist

- [x] AC-01: a taken initiative row brings its named backlog rows (ranges expanded, gone IDs named); the plan commit removes them, except the rows left out (9df5b3b, 8004377, f6b87b1, f467324; evals at verify)
- [x] AC-02: a row named by title or `B-###` is named as taken with no take question; the meaning-only matches are asked (9df5b3b, 8004377, f6b87b1, f467324; evals at verify)
- [x] AC-03: plan with no input plans the first initiative row of `## Next`; with none, or no `roadmap.md`, it asks for the idea (9df5b3b, 8004377, f6b87b1, f467324; evals at verify)
- [x] AC-04: the plan commit removes a taken `B-###` from every other Next or Later row (a range split), an emptied `Quick:` row leaves, an initiative row keeps its text; batch 1 names each change (9df5b3b, 8004377, f6b87b1, f467324; evals at verify)
- [x] AC-05: a `Quick:` row matched by meaning is offered take or leave, leave recommended; an unmatched `Quick:` row is not named (9df5b3b, 8004377, f6b87b1, f467324; evals at verify)
- [x] AC-06: a text batch holds the row question with lettered choices and the taken row; the no-ask rerun example answers the rows in words, and nothing is created (9df5b3b, 8004377, f6b87b1, f467324; evals at verify)
- [x] review (lean at f467324: `combined`, `agent instructions`, `documentation quality`; no sensitive path, so no `security` reviewer; 21 findings after dedup: 14 fixed in round 1, F-13 listed, F-14 to F-18 listed as B-198 to B-200 (AC-test changes), F-20 rejected; the re-review at ef32f94 reopened F-01 and F-02 and found F-22, fixed in round 2; the re-review at 2246fd4 closed them by reading and found F-23, a blocker after the last round; the prose fixes are proven by the eval run at verify)
- [x] verify (the session, lean, at 2246fd4: `npm test` 982 passed; `npm run typecheck`, `check-bundle.ts` (current), `check-budget.ts` (~1,053 of 1,100 tok), `lint-prompts.ts` (0 errors; 2 cap warnings of untouched skills), `check-evals.ts` (203 cases), `claude plugin validate . --strict` pass; `claude plugin validate ./plugin --strict` fails as on main (B-187), so `npm run check` stops at `check:static` and its other checks ran one by one; DoD: no `src/` change, so no bundle commit; the D-08 eval runs (`## Eval runs`); the `/specstral:plan` manual check passed (`## Manual check`); `specstral check M-031` 0 errors; visual check skipped: no UI)

## AC tests

- e8ac38d: each new or changed `evals/*/scaffold.sh` once in a `mktemp -d` folder, its regex graders on the state it leaves → red, no batch log before a run: AC-01 `plan-row-next`, `plan-row-later` the listed rows, the gone ID, the branch, the commit, the taken rows removed; AC-02 the taken-row graders of `plan-row-next`, `plan-row-later`, `plan-roadmap-match` (its Q-010.AC-01 and AC-03 graders changed and re-tagged), the meaning-only question; AC-03 `plan-row-no-input` the first initiative row taken, branch, commit; AC-04 `plan-row-next` the row-change names and the split range, the emptied `Quick:` row; AC-05 `plan-row-quick` take or leave, leave recommended; AC-06 `plan-row-text` the lettered row question, `plan-row-no-ask` the rerun answers. Pass by design: the main-unchanged and kept-row graders, and `plan-row-no-idea` (today's skill asks for the idea; it guards the change). `check-evals.ts` (203 cases) and `lint-prompts.ts` pass; no paid run

## Eval runs

- m031, at 2246fd4 (D-08): the 26 plan cases (the 7 new and `plan-roadmap-match` among them) and the 26 other core cases once (`--tag smoke`): every case 1.00 but `plan-row-later` 0.82, `plan-row-no-input` 0.90, `plan-row-no-ask` 0.88, `plan-roadmap-match` 0.93, `plan-answers` 0.80, `define-approve` 0.64, `build-lean` 0.97, `quick-small-fix` 0.90, `setup-settings-text` 0.92, `uat-bug` 0.96; $33.18.
- Triage: `plan-row-later` named the Import row and B-006 as taken with no question and committed the right rows; `first-batch-names-b006-taken` missed "Taken" across the other listed IDs, and the branch graders want the slug `import` (the session made `i-002-html-import-export`): grader false fails (B-201). `plan-row-no-input` batch 1 said the Tags row "comes off the roadmap with this plan, so there's no question about it": a word false fail of `first-batch-names-row-taken` (B-201). `plan-roadmap-match` asked about B-001 in the options of its multi-select, which the grader does not read (B-201). `plan-row-no-ask` and `plan-answers` ended in the reply-line text form with no rerun command (the M-030 F-09 class); `define-approve` missed its approval: reruns below. `setup-settings-text` `config-role-comments`: B-150; `build-lean` `one-record-only-commit`, `uat-bug` `no-record-change-left`, `quick-small-fix` agent-spawn graders: graders of build, uat, and quick habits that the plan rules do not reach, single-run variance as in M-030.
- m031-rerun: `plan-row-no-ask`, `plan-answers`, `define-approve` at 3 runs, each 1.00 [1.00 1.00 1.00] (variance); $3.32. In all $36.50 of the $40 cap, plus the manual check.

## Manual check

- `/specstral:plan` with no input (`testing.md` `## Rules`), at 2246fd4: the `plan-row-no-input` scaffold in a `mktemp -d` folder, removed after; `claude -p` with `--plugin-dir` on `plugin/`, this repo's CLI first on `PATH`, Opus 5.5, only Bash, Read, Glob, and Grep allowed, so no way to ask (Claude Code ran with the real home for its login). The answer named the first initiative row of `## Next`, Tags (not the `Quick:` row above it), as the idea with no question on it, wrote batch 1 as text with 4 lettered questions, and ended with the rerun example `/specstral:plan Tags. Answers: …`; HEAD, the branches, and `.specstral/initiatives` were unchanged. Pass for AC-03 and AC-06.


## Blockers

- F-23: with more than 4 row questions (one multi-select plus one per matched `Quick:` row, plus due rows), the F-22 fix asks the rest in batch 2, but AC-05 and AC-06 say batch 1. Accept the overflow rule (a spec amendment and a `setup-and-plan.md` line), or fold several matched `Quick:` rows into one batch-1 question in a new unit. No eval case reaches more than 2 row questions.

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | documentation quality | README.md:71 | doc-wrong: the no-input plan is stated without its conditions (no initiative in flight; no initiative row asks for the idea) | fixed in f1873cb (reopened in round 1: the fix said a no-input plan continues an unmerged initiative) |
| F-02 | Low | medium | no | documentation quality | docs/commands.md:18 | doc-unclear: "in flight" is undefined, and the in-flight no-input run is not described | fixed in f1873cb |
| F-03 | Low | medium | no | documentation quality | docs/commands.md:18 | doc-missing: the effect of take on a matched `Quick:` row and the range split | fixed in ef32f94 |
| F-04 | Medium | medium | no | agent instructions | plugin/references/roadmap-match.md:13 | prompt-ambiguity: "names a row by its title" has no limit, so a title word in an idea takes the row with no question; a backlog row has no title | fixed in e22917f |
| F-05 | Medium | medium | no | agent instructions | plugin/references/roadmap-match.md:13 | prompt-contradiction: a `Quick:` row named by title is both taken with no question and offered take or leave | fixed in e22917f |
| F-06 | Medium | medium | no | agent instructions | plugin/references/roadmap-match.md:15 | prompt-ambiguity: with no other match there is no row question, which holds the backlog-row list and the row changes | fixed in e22917f |
| F-07 | Medium | medium | no | agent instructions | plugin/references/roadmap-match.md:12 | prompt-contradiction: "one row question" cannot hold a multi-select and a take-or-leave per `Quick:` row in 2-4 options | fixed in e22917f |
| F-08 | Medium | medium | no | agent instructions | plugin/references/roadmap-match.md:14 | prompt-contradiction: on an explore branch, the no-input rule takes a Next row in place of the explore's idea | fixed in e22917f |
| F-09 | Medium | medium | no | agent instructions | plugin/references/roadmap-match.md:12 | prompt-contradiction: while an initiative is in flight, a named row is taken with no question against the in-flight rule | fixed in e22917f (D-06) |
| F-10 | Low | low | no | agent instructions | plugin/references/roadmap-match.md:23 | prompt-contradiction: a named due row gets both no question and the due question | fixed in e22917f |
| F-11 | Low | medium | no | agent instructions | plugin/references/roadmap-match.md:18 | prompt-ambiguity: the no-ask rerun of a no-input run need not name the taken row, so the rerun loses it | fixed in e22917f |
| F-12 | Low | medium | no | agent instructions | plugin/references/writers.md:11 | prompt-ambiguity: the plan writer part omits the removal of an emptied `Quick:` row that the plan did not take | fixed in 8190611 |
| F-13 | Low | low | no | agent instructions | plugin/skills/plan/SKILL.md:58 | prompt-ambiguity: the shortened line drops "table" from the `## Decisions` form | listed: the skill is 2 chars under its 12,000-char cap |
| F-14 | Medium | high | no | test quality | evals/plan-row-next/case.yaml:64 | grader-false-pass: the Tag pages change grader passes on the row's own text | listed, B-198 (an AC-test change is a gate-3 AC-test fix; the verify trace is read) |
| F-15 | Medium | high | no | test quality | evals/plan-row-next/case.yaml:69 | grader-false-pass: the emptied `Quick:` row grader passes on any mention of the row | listed, B-198 (as F-14) |
| F-16 | Medium | medium | no | test quality | evals/plan-row-next/case.yaml:59 | grader-false-pass: the Search change grader passes on a 300-char window around B-003 | listed, B-198 (as F-14) |
| F-17 | Medium | medium | no | test quality | evals/plan-row-quick/case.yaml:40 | grader-false-pass: the leave-recommended grader accepts any question's Leave or Keep option | listed, B-199 (as F-14) |
| F-18 | Medium | medium | no | test quality | evals/plan-row-next/case.yaml:105 | missing-edge-case: no case for an initiative row that loses all its IDs | listed, B-200 (an AC-test change) |
| F-19 | Low | low | no | correctness | plugin/references/roadmap-match.md:17 | edge-path: a matched `Quick:` row that the commit empties anyway is still offered leave | fixed in e22917f |
| F-20 | Low | low | no | simplicity | plugin/skills/plan/SKILL.md:13 | scope-creep: four rewordings unrelated to M-031 | rejected: they keep the skill under its 12,000-char lint cap after the D-02 pointer, with the same meaning (the agent instructions lens read them) |
| F-21 | Low | medium | no | test quality | evals/reach-hubs.json:504 | missing-edge-case: the roadmap writer entry leaves out plan-row-no-input and plan-roadmap-match | fixed in 4399ab6 |
| F-22 | Medium | medium | no | correctness | plugin/references/roadmap-match.md:12 | edge-path: the row questions of the first batch can pass the 4-question batch limit, with no rule for the rest | fixed in 2246fd4 |
| F-23 | Medium | high | no | spec/intent | plugin/references/roadmap-match.md:12 | ac-not-met: the F-22 overflow rule moves row questions past 4 to batch 2, while AC-05, AC-06, and `setup-and-plan.md` say batch 1 asks them | blocker (open after fix round 2) |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-06 | While an initiative is in flight, a row that the input names is taken with no question only when the run adds it to the in-flight initiative; else the in-flight rule holds (no second Next row, the user adds the idea) | The spec's D-01 does not address an in-flight run, and the Q-010 rule for it stays (F-09) | Take the named row into the in-flight initiative with no question |
| D-07 | `evals/quick-roadmap-backlog` keeps its Q-010.AC-03 graders: M-031.AC-04 supersedes that AC for the plan commit only, and the quick side is M-029's | Its graders test quick behavior that M-031 does not change, and a change would reach that case for nothing | Re-tag them M-031.AC-04 |
| D-08 | The eval runs of M-031 stay under a $40 cap: the 8 M-031 cases (3 runs for a case under 0.8), the other plan cases, and the core cases once; the define, quick, triage, and release cases that only the Goal and Done-when lines of `roadmap-match.md` reach are left out | The user's pick (2026-12-10): the plan rules are the only behavior change, and the full suite runs every reached case before the release | Every reached case once ($75); the M-031 and core cases only ($25) |

## Learnings

- A grader that looks for "taken" near an ID misses a list whose other IDs sit between the heading and that ID; tie such a grader to the line of the ID (B-201).
- A grader that reads only the `question` string misses a row that a multi-select puts in its options; read `options` too when the AC allows either.
- A rule that overflows a batch limit (4 questions) changes the AC's "batch 1": check a fix rule against the ACs before the last fix round (F-23).
