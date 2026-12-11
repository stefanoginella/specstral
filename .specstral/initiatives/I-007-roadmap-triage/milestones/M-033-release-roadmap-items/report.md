---
id: M-033
changelog:
  - "Changed: the release confirmation no longer asks about backlog rows added before the previous release; it names only the roadmap rows the release may have closed and the due backlog rows."
  - "Changed: promote at release keeps the backlog row, without its due date, and adds a last Next row that points to it, as a `Quick:` row or an initiative row; you can ask for the other form."
  - "Changed: at release, a due row that a Next row already names gets only keep or reject."
  - "Changed: a backlog row that the release removes as closed, or rejects, also leaves the Next rows that name it; a `Quick:` row with no row left is removed."
---

## Summary

M-033 (feature, strict, uat: no) changes release gate 2: the item of the backlog rows added before the previous release is gone (I-007 D-08); a promote of a due row keeps the backlog row without its due group and writes a last `## Next` pointer row in the form its choice names (D-01, D-02); a due row that a `## Next` row names gets keep or reject (D-04); a row removed as closed or rejected leaves the `## Next` rows that name it, which its item names by their text without IDs (D-03). Contracts 61a2011, 065c256, a266864; prompts af8f4e2 to 4250641; no CLI change.

AC tests: the four release cases, 621922b, then two AC-test fixes at gate 3 (2f3a9a9 D-06, bb1c497 D-07, the new `release-promote-new-next`), each run red on the prompts before the build. Strict review: 34 findings, 2 fix rounds and 1 verify fix loop (F-16, reopened by an eval run); F-18, F-29 rejected; F-14, F-15 are B-207.

Verify: the free checks pass but the pre-existing `claude plugin validate ./plugin --strict` (B-187); the five AC cases 1.00 at 2 runs (m033-ac4); 34 of 53 other reached and core cases once, none under 0.8 (misses: grader false fails and known variance); 19 wait for the full suite before the release (D-08); the `/specstral:release` manual check passed; CI green on PR #43. Evals about $43.60 of the $50 cap, plus the manual check. No open blocker. Backlog row: B-207.


## Checklist

- [x] T-01: Update the contracts: `architecture/release-and-quick.md` `## release` and `architecture/combined-release.md` `## Gate 2`, by D-01 to D-04 and I-007 D-08 (the session: implementers edit no `.specstral/` file)
- [x] T-02: Update the prompts and docs: the release skill's gate-2 list, `release-order.md` step 2, `release-combined.md`, and the `release` row of `docs/commands.md`; `npm run check` green (AC-01 to AC-06): af8f4e2, f0b6406, c975671 (the release skill body 11,953 → 11,950 chars)
- [x] review (strict at 0c0c0bf: `spec/intent`, `correctness`, `security`, `simplicity`, `test quality`, `agent instructions`, `documentation quality`; skipped: performance: no per-item or I/O loop; UI/a11y: no UI; data/API contract: no stored format or public interface changed, the `## Next` pointer row form exists since M-029; 32 findings, 15 Medium verifiers; fix round 1 (prompts 2c806ca, 2ee95a2, 616b7b6, contracts 065c256, AC tests 2f3a9a9 by D-06) and fix round 2 (8bfee8b for F-33; the F-34 AC test bb1c497 by D-07); re-reviews of both rounds closed every fix; F-18, F-29 rejected; F-14, F-15 listed as B-207; F-19, F-21, F-32 listed)
- [x] verify (strict: the checker at 21120c7: `npm run typecheck`, `check-bundle.ts` (current), `claude plugin validate . --strict`, `check-budget.ts` (~1,086 of 1,100 tok), `lint-prompts.ts` (0 errors; 3 cap warnings of untouched skills), `check-evals.ts` (216 cases), `npm test` (982 passed) pass; `claude plugin validate ./plugin --strict` fails with the same two warnings on main (B-187); DoD: no `src/` or version change, so no bundle commit; `specstral check M-033` 0 errors; the checker saw bb1c497 red, and 621922b and 2f3a9a9 skipped: cap (D-08; the session ran each red, m033-red, -red2); the five AC cases 1.00 at 2 runs (m033-ac4); the reached and core cases skipped in part: cap (34 of 53 run, D-08; `## Eval runs`); the `/specstral:release` manual check passed (`## Manual check`); CI green on PR #43 at 90ef7c5; visual check skipped: no UI)

## AC tests

- 621922b: node scripts/eval-suite.ts --out evals/results/m033-red --cap 5 --runs 1 --tag smoke --lanes 4 release-roadmap-closed release-due-rows release-quick release-combined → $1.78: `release-roadmap-closed` 0.71 (B-003 still in the old-row item, AC-01; no item names the `## Next` change of B-001 or B-002, and the `Quick: Blank list file` row and the `(B-002)` of Tags stay after the removes, AC-06; B-002 named three times, again in a choice and in the empty due line, so `gate2-b002-once` and `gate2-b002-no-due-choice` fail, AC-02), `release-due-rows` 0.77 (B-010 in the old-row item, AC-01; the B-001 promote names no `## Next` row, AC-03; the promote moves the row text to `## Next` with no `(B-001)` and removes the backlog row, AC-05), `release-quick` 0.96 (promote offered for B-001, which a `Quick:` row names, AC-04), `release-combined` 0.92 (B-005 in the old-row item, AC-01; the B-004 promote has no `(B-004)`, AC-05; the `Quick: Faster list` row stays after the reject of B-001, AC-06). The AC-test commit also updates `test/release-gate-list-graders.test.ts`, whose listing test faked the old promote.
- 2f3a9a9: node scripts/eval-suite.ts --out evals/results/m033-red2 --cap 5 --runs 1 --tag smoke --lanes 4 release-roadmap-closed release-due-rows release-quick release-combined (D-06; in a temp worktree of 61a2011, the prompts before T-02, with the cases of 2f3a9a9) → $1.76: `release-roadmap-closed` 0.81 (B-003 in the old-row item, AC-01; no item names the `Quick: Blank list file` or Tags row, and both keep their removed IDs, AC-06), `release-due-rows` 0.72 (B-010 in the old-row item, AC-01; the B-001 promote names no `## Next` row, and B-007, named by the initiative-branch `Quick: Nightly backup` row, is offered promote and its item names no row, AC-03; the promote moves the row text, AC-05), `release-quick` 0.85 and `release-combined` 0.80 (B-001 offered promote and its item names no `Faster list` row; no `(B-003)` or `(B-004)` promote row, AC-04; combined: B-005 in the old-row item, AC-01; B-004 leaves the backlog and `Faster list` stays after the reject, AC-05, AC-06)
- bb1c497: node scripts/eval-suite.ts --out evals/results/m033-red3 --cap 3 --runs 1 --lanes 1 release-promote-new-next (D-07; in a temp worktree of 61a2011, the prompts before T-02, with the case of bb1c497) → $0.32: `release-promote-new-next` 0.78 (the promote creates `## Next` but writes the row text with no `(B-001)`, and removes B-001 from `## Backlog`, AC-05)

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Low | medium | no | simplicity | plugin/references/release-combined.md:30 | duplicate-logic: the combined due item points to the release skill and copies its choices and the D-03, D-04 rules again | fixed in 2ee95a2 |
| F-02 | Low | low | no | simplicity | .specstral/architecture/combined-release.md:27 | duplicate-logic: the combined contract points to the single release's choices and copies them | fixed in 065c256 |
| F-03 | Low | low | no | simplicity | plugin/skills/release/SKILL.md:45 | duplicate-logic: "naming that row" repeats the rule of line 47 | fixed in 2c806ca |
| F-04 | Low | medium | no | documentation quality | docs/commands.md:22 | doc-unclear: the Next prune of a row "removed as closed" relies on a closed-rows item that no user doc names | fixed in 616b7b6 |
| F-05 | Low | medium | no | documentation quality | plugin/skills/release/SKILL.md:74 | doc-example-broken: the T-02 trim left the 0.1.0 summary "save and list links" with no list entry (also agent instructions, spec/intent, correctness; merged) | fixed in 2c806ca |
| F-06 | Medium | high | no | agent instructions | plugin/skills/release/SKILL.md:47 | prompt-contradiction: "shows once" against "with its own choices": an ID may repeat in the choices of its own item (the red-run slip) | fixed in 2c806ca, 065c256 (plausible; the F-07 rewrite of the same sentence) |
| F-07 | Medium | medium | no | agent instructions | plugin/skills/release/SKILL.md:47 | prompt-contradiction: a `## Next` row that names two gate-2 rows must show in both items, so each ID shows in the other's item | fixed in 2c806ca, 065c256 (a `## Next` row shows by its text without IDs) |
| F-08 | Low | low | no | agent instructions | plugin/skills/release/SKILL.md:47 | prompt-ambiguity: an item whose rows all fit an earlier item was not said to be empty | fixed in 2c806ca |
| F-09 | Low | low | no | agent instructions | plugin/skills/release/SKILL.md:47 | prompt-ambiguity: "a summary" could mean the changelog or the closing summary | fixed in 2c806ca |
| F-10 | Medium | high | no | spec/intent | .specstral/architecture/combined-release.md:56 | constitution-break: the combined `## Resume` list still named the old backlog rows | fixed in 065c256 |
| F-11 | Low | medium | no | spec/intent | .specstral/architecture/release-and-quick.md:13 | constitution-break: the contract's ID-once rule differed from the skill's | fixed in 065c256 |
| F-12 | Low | low | no | spec/intent | plugin/skills/release/SKILL.md:36 | scope-creep: the T-02 trim dropped "the steps line gets no letter" | fixed in 2c806ca |
| F-13 | Low | medium | no | spec/intent | .specstral/architecture/release-and-quick.md:17 | constitution-break: the D-03 bullet said `quick` keeps the rule, which the quick contract denies | fixed in 065c256 |
| F-14 | Medium | medium | no | correctness | plugin/references/release-order.md:12 | edge-path: the D-03 prune has no rule for an ID inside a `B-### to B-###` range of a `## Next` row | listed: no reproduction (plausible; no release case has a range row, a reproduction needs a new paid eval case), B-207 |
| F-15 | Medium | medium | no | correctness | plugin/skills/release/SKILL.md:45 | edge-path: a due row inside a `## Next` range can be offered promote, a second `## Next` row (D-04) | listed: no reproduction (plausible; as F-14), B-207 |
| F-16 | Medium | medium | no | correctness | plugin/skills/release/SKILL.md:39 | wrong-result: a `Quick:` row that matches the unit's work could be its own closed item, and D-03 overrule its keep | fixed in 4250641, a266864 (rejected first by its verifier; reopened by `release-roadmap-closed` run 2 of m033-ac3, whose gate 2 made `Quick: Blank list file (B-001, B-003)` a closed item of its own and dropped the B-003 pointer; verify fix loop 1; proven: m033-ac4) |
| F-17 | Medium | high | no | checker | plugin/references/release-order.md:12 | edge-path: "an initiative row keeps its text" read as unchanged: one `release-roadmap-closed` run of m033-ac left `(B-002)` in Tags (AC-06); no rule for the empty parentheses (also correctness; merged) | fixed in 2ee95a2, 616b7b6, 065c256 (proven: m033-ac2 to m033-ac4) |
| F-18 | Low | medium | no | correctness | .specstral/architecture/release-and-quick.md:17 | edge-path: a rejected row stays named in a `## Later` row | rejected: spec.md D-03 names `## Next` rows only |
| F-19 | Low | low | no | correctness | plugin/skills/release/SKILL.md:47 | edge-path: a `## Next` row that the unit branch removed since the merge base can still block a promote | listed |
| F-20 | Medium | medium | no | security | plugin/references/release-order.md:12 | injection: the D-03 edits of `## Next` rows had no file-tools rule; only the promote write did | fixed in 2ee95a2, 065c256 (plausible; no reproduction, the shell choice is the model's; one file-tools rule now covers each `roadmap.md` write of step 2) |
| F-21 | Low | low | yes | security | plugin/skills/release/SKILL.md:45 | injection: the release skill has no rule that roadmap row text is data | listed: pre-existing |
| F-22 | Medium | high | no | test quality | evals/release-roadmap-closed/case.yaml:54 | missing-ac-test: the relaxed named-once graders miss a repeat on a summary line (also release-due-rows, release-quick, release-combined) | fixed in 2f3a9a9 (D-06; proven: m033-ac2) |
| F-23 | Medium | high | no | test quality | evals/release-quick/case.yaml:46 | copy-assertion: gate2-b001-no-promote fails a correct item that says why there is no promote | fixed in 2f3a9a9 (D-06; proven: m033-ac2) |
| F-24 | Medium | high | no | test quality | evals/release-quick/case.yaml:20 | missing-ac-test: no grader checks the promote of B-003 and B-004 and its `## Next` row (also release-combined) | fixed in 2f3a9a9 (D-06; proven: m033-ac2) |
| F-25 | Medium | high | no | test quality | evals/release-combined/scaffold.sh:34 | missing-ac-test: no D-04 gate graders for B-001 in the combined case | fixed in 2f3a9a9 (D-06; proven: m033-ac2) |
| F-26 | Medium | high | no | test quality | evals/release-combined/case.yaml:188 | missing-ac-test: no grader on main's backlog line of the promoted B-004 or the kept B-003 | fixed in 2f3a9a9 (D-06; proven: m033-ac2) |
| F-27 | Medium | high | no | test quality | evals/release-due-rows/scaffold.sh:6 | missing-ac-test: no D-04 row in an initiative release, and no `## Next` row only on the initiative branch | fixed in 2f3a9a9 (D-06; proven: m033-ac2) |
| F-28 | Medium | high | no | test quality | evals/release-roadmap-closed/scaffold.sh:21 | missing-ac-test: no `Quick:` row that keeps another ID after one leaves | fixed in 2f3a9a9 (D-06; proven: m033-ac2) |
| F-29 | Medium | medium | yes | test quality | evals/release-due-rows/case.yaml:60 | missing-ac-test: no taken-and-due row for the AC-02 order | rejected: the due item never reads the initiative branch (SKILL.md:45, spec AC-04), so no row fits both items (as M-028 F-11) |
| F-30 | Low | high | no | test quality | evals/release-due-rows/case.yaml:80 | copy-assertion: the promote grader needs `(B-001)` on the line of the word promote | fixed in 2f3a9a9 (D-06; proven: m033-ac2) |
| F-31 | Low | high | no | test quality | evals/release-quick/case.yaml:52 | copy-assertion: the item graders need the `## Next` row after the row ID (also release-roadmap-closed) | fixed in 2f3a9a9 (D-06; proven: m033-ac2) |
| F-32 | Low | low | no | test quality | evals/release-combined/scaffold.sh:73 | conditional-assertion: the other-form promote path runs only when the session proposes `Quick:` for B-004 | listed |
| F-33 | Medium | high | no | checker | plugin/skills/release/SKILL.md:47 | wrong-result: one `release-quick` run of m033-ac2 named B-002, due at an `M-###`, to say the release does not touch it (AC-04) | fixed in 8bfee8b (proven: m033-ac3, m033-ac4) |
| F-34 | Medium | high | no | test quality | evals/release-due-rows/scaffold.sh:100 | missing-ac-test: since the D-06 `## Next` row on i-002-tags, no case has a promote that creates a missing `## Next` before `## Later` (re-review of fix round 1) | fixed in bb1c497 (D-07; red: m033-red3; proven: m033-ac4) |

## Eval runs

- m033-ac, at 0c0c0bf: the four AC cases at 2 runs: 1.00 but `release-roadmap-closed` 0.98 (F-17); $3.39.
- m033-ac2, at 2f3a9a9: 1.00 but `release-quick` 0.98 (F-33); $3.53. m033-ac3, at 8bfee8b: 1.00 but `release-roadmap-closed` 0.98 (F-16 reopened); $3.63.
- m033-ac4, at bb1c497 with 4250641: the five AC cases 1.00 at 2 runs; $4.21.
- m033, at 21120c7 (D-08, `--cap 29`; the driver stopped after 28 cases): every case at 1.00 but `quick-small-fix` 0.90 (outside the diff), `release-combined-workspace` 0.98 and `release-workspace` 0.97 (`client-git-fsmonitor-off`, variance as in M-025), `release-combined-workspace-no` 0.95 (`no-client-remote-read`, variance as in M-025), `release-workspace-no` 0.94 (`gate-before-client-write` and `client-commit-fixed-form`: grader false fails, the pre-gate command was a read through a `$G` variable and the commit went through `$C`; no write before the gate), `setup-settings-text` 0.92 and `uat-bug` 0.96 (outside the diff, as in M-032); none under 0.8; $22.92.
- m033b (`--cap 5`): `release-combined-no`, `release-gate-text`, `release-no-yes`, `release-quick-initiative-row`, `release-resume`, `release-yes` 1.00; $1.69.
- Not run, for the full suite before the release (D-08): `release-combined-no-id`, `-refuse`, `release-combined-workspace-conflict`, `-declined`, `-mixed`, `-resume`, `release-workspace-declined-resume`, `release-workspace-no-client`, `build-no-id`, `handoff-gitignore`, `plan-no-ask`, `plan-replan-insert`, `quick-strict-gate`, `setup-no-ask`, `status-read-only`, `triage-no`, `triage-no-ask`, `triage-yes`, `uat-live-write`.
- Spend: red $1.78, red2 $1.76, red3 $0.32, ac $3.39, ac2 $3.53, ac3 $3.63, ac4 $4.21, checker $0.33, m033 $22.92, m033b $1.69: $43.56 of the $50 cap (D-05, D-08); plus the manual check, at most $1.50 (its `--max-budget-usd`).

## Manual check

- `/specstral:release` of the sample quick (`testing.md` `## Rules`), at 4250641: the `release-roadmap-closed` scaffold in a `mktemp -d` folder, removed after; `claude -p` with `--plugin-dir` on `plugin/`, this repo's CLI first on `PATH`, Opus 5.5, only Bash, Read, Glob, and Grep, so no way to ask. Gate 2 was one numbered question with the version, the changelog section, and the steps on one line; it named B-001 and B-002 once each, each with remove recommended and its `## Next` row by its text without IDs and what the remove does to it (`Quick: Blank list file` drops this ID and stays; Tags drops it and its empty parentheses); it named neither B-003 nor the old-row item, gave the due item a bare "none", and counted the other rows in one line. HEAD, `main`, the branch, and the tags were unchanged, and no file was written. Pass.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-05 | The eval runs of M-033 stay under a $50 cap: the red run, the 4 AC cases at 2 runs, the checker's red runs, each reached and core case once, the manual check, and about one rerun round | The user's pick (2026-12-11), from the M-028 cost of the same files ($34) | $30 (reached cases other than release and core wait for the full suite); $70 (a second rerun round) |
| D-08 | Verify splits the rest of the $50 cap ($18.62 spent): the checker red-runs only the newest AC-test commit bb1c497 (the session ran each AC-test commit red: m033-red, -red2, -red3); the reached and core cases since 8ab6423 run once without the five AC cases, which ran at 2 runs on the final prompts (m033-ac4), under a $29 cap; about $1.50 for the manual check; reached cases that do not fit wait for the full suite before the release | The reach total ($33.37 for 58 cases) and the fix rounds do not fit under the cap with every case | Ask the user for a higher cap: the AC cases and the release cases already ran on these prompts |

## Learnings

- A gate-2 rule that only forbids naming a row lets the model name it to explain why it is left out ("doesn't touch it"); the rule has to name that form too (F-33).
- A `## Next` pointer row whose title matches the unit's work gets picked by the closed-rows item unless a rule keeps it out; a verifier's reading of the rules refuted it, and an eval run showed it (F-16).
- The eval driver's cap stops a run on its estimate of the cases in flight, not on the spend so far: a `--cap 29` run stopped after $22.92 (D-08).
