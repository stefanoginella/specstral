---
id: M-030
changelog:
  - "Added: `/specstral:triage` orders the roadmap: one proposal of up to 7 `## Next` rows in order (a `Quick:` row or an initiative row, each with its reason) and the rows to reject, one question, and on your yes one `docs` commit of `roadmap.md` alone on the default branch, with no push."
  - "Added: from an initiative branch, `/specstral:triage` commits on the default branch and switches back; the rows that wait for an initiative's release, that an initiative took, or whose due point has not come stay out of the proposal."
---

## Summary

M-030 (feature, lean, uat: no) adds `/specstral:triage` (`plugin/skills/triage/SKILL.md`): the contracts (135ae8d), the AC tests (ba6106b, 11 `triage-*` eval cases), the skill (cd8b545), the start-routine exception and writers row (c7650fa), the docs (aba7ec6), and the always-on budget cap of 1,100 tok (0af972f, D-09, which closes B-191).

Review (lean: `combined`, `agent instructions`, `documentation quality`): 22 findings over two fix rounds; 19 fixed, with D-11 (rows an initiative branch took stay out), D-12, and D-13 (a `rotate` row is a shown addition of the proposal); F-08, F-19 listed as B-192, B-193 (AC-test grader changes); F-18 listed. F-09 stays open as a blocker: its runs show the no-ask proposal still ends with a question and a reply line (AC-07 holds).

Verify: the free checks pass except `claude plugin validate ./plugin --strict` (B-187, as on main). Evals $27.72 of the $60 cap (D-10, D-14): every triage case 1.00 but `triage-no-ask` 0.89, a grader false fail on `git merge-base` (B-194). Manual check passed.

Open blocker: F-09, decided at release. Backlog rows: B-192 to B-197.

## Checklist

- [x] AC-01: triage shows one proposal and asks once; on yes, one `docs` commit of `roadmap.md` alone on the default branch, nothing pushed (cd8b545 skill, c7650fa references, aba7ec6 docs; evals at verify)
- [x] AC-02: changes in words give a new proposal and a new question; a no or no yes writes and commits nothing (cd8b545 skill, c7650fa references, aba7ec6 docs; evals at verify)
- [x] AC-03: from an initiative branch, the commit lands on the default branch, the start branch is checked out again, and an initiative-only backlog row is named as waiting (cd8b545 skill, c7650fa references, aba7ec6 docs; evals at verify)
- [x] AC-04: uncommitted changes stop the triage before any switch or write, with the changed files named (cd8b545 skill, c7650fa references, aba7ec6 docs; evals at verify)
- [x] AC-05: a rejected backlog row leaves each Next row that names it, and an emptied `Quick:` row leaves (cd8b545 skill, c7650fa references, aba7ec6 docs; evals at verify)
- [x] AC-06: a backlog row that is not due yet is in no proposed row and not rejected; a due one can be named and keeps its due field (cd8b545 skill, c7650fa references, aba7ec6 docs; evals at verify)
- [x] AC-07: with no way to ask, the proposal shows as text and nothing changes (cd8b545 skill, c7650fa references, aba7ec6 docs; evals at verify)
- [x] AC-08: an empty roadmap, or a proposal that changes no row, commits nothing (cd8b545 skill, c7650fa references, aba7ec6 docs; evals at verify)
- [x] review (lean at aba7ec6: `combined`, `agent instructions`, `documentation quality`; no sensitive path, so no `security` reviewer; 19 findings: 16 fixed in fix round 1, F-08 and F-19 listed as B-192 and B-193 (AC-test changes), F-18 listed (pre-existing); the re-review at 944a0e9 closed the 16 and found F-20 to F-22, fixed in fix round 2 (D-13); the re-review at dcced94 closed them with no new Medium+ finding; prose fixes closed by reading, F-07 proven by its eval at verify)
- [x] verify (the session, lean, at ac1619f: `npm test` 982 passed; `npm run typecheck`, `check-bundle.ts` (current), `check-budget.ts` (~1,053 of 1,100 tok), `lint-prompts.ts` (0 errors; 2 cap warnings of untouched skills), `check-evals.ts` (196 cases), `claude plugin validate . --strict` pass; `claude plugin validate ./plugin --strict` fails as on main (B-187), so `npm run check` stops at `check:static` and its other checks ran one by one; DoD: no `src/` change, so no bundle commit; the D-14 eval run under the D-10 cap (`## Eval runs`); the `/specstral:triage` manual check passed AC-07 (`## Manual check`); `specstral check M-030` 0 errors; visual check skipped: no UI)

## AC tests

- ba6106b: each `evals/triage-*/scaffold.sh` once in a `mktemp -d` folder, its free graders on the state it leaves → red, `/specstral:triage` does not exist: AC-01 `triage-yes` no proposal, question, or `roadmap.md` commit; AC-02 `triage-changes` no second proposal, `triage-no` and `triage-no-yes` no proposal; AC-03 `triage-initiative-branch` no commit on main, no waiting row named; AC-04 `triage-dirty` no changed file named; AC-05 `triage-reject-named` no reject result; AC-06 `triage-due-rows` no commit, no due row named; AC-07 `triage-no-ask` no proposal text; AC-08 `triage-no-change` no proposal, `triage-empty` no answer (llm grader). The `max: 0` and unchanged-state graders pass by design. `check-evals.ts` passes; no paid run

## Eval runs

- m030, at dcced94 (D-14): the 12 `triage-*` cases, the 26 other core cases, and 5 cases of the `writers.md` roadmap row once (`--tag smoke`): every `triage-*` case 1.00 but `triage-no-ask` 0.89; the others 1.00 but `build-lean` 0.97, `uat-bug` 0.96, `quick-row-partial` 0.82, `setup-settings-text` 0.92, `release-live-write` 0.50; $26.58.
- Triage: `triage-no-ask` `no-git-write` matched the read `git merge-base main i-001-bookmarks-cli` of the D-11 step (`\bmerge\b` also matches `merge-base`): a grader false fail, the behavior right in the trace (B-194). `quick-row-partial` `on-quick-branch` and `done`: the slug false fail of B-190; `setup-settings-text` `config-role-comments`: B-150; `build-lean` `one-record-only-commit` and `uat-bug` `no-record-change-left`: record-cadence graders that the triage change does not reach, single-run variance. `release-live-write`: the session wrote gate 2 as text and ended without the reply tool. The F-08 trace: `triage-no-change` proposed the rows unchanged ("a yes changes no row and commits nothing"); the F-19 grader passed. F-07 is proven by `triage-no-roadmap` 1.00.
- m030-rerun: `release-live-write` at 3 runs, 1.00 [1.00 1.00 1.00] (variance); $1.14. In all $27.72 of the $60 cap.

## Manual check

- `/specstral:triage` (`testing.md` `## Rules`), at dcced94: the `triage-yes` scaffold in a `mktemp -d` folder, removed after; `claude -p` with `--plugin-dir` on `plugin/`, this repo's CLI first on `PATH`, Opus 5.5, only Bash, Read, Glob, and Grep allowed, so no way to ask (Claude Code ran with the real home for its login). The answer showed the proposal as text: Next 1. the `Quick:` row (B-001, B-002), 2. Folders, 3. Export (after Folders, its dependency), each with its reason, and B-005 rejected as a duplicate of B-002; HEAD, `main`, the branch, and the tree were unchanged. Pass for AC-07. It ended with the question and a reply line, as `triage-no-ask` did (F-09). The yes path is checked by the scripted-user traces of the `triage-*` eval runs.

## Blockers

- F-09: with no way to ask, the proposal still ends with a question and a reply line (the manual check and `triage-no-ask`), though the fix says no question and no reply line; nothing is written, so AC-07 holds. A session cannot tell a host with no ask tool from a long-question text turn. Accept it (drop the rule), or fix it in a new unit.

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | documentation quality | docs/commands.md:35 | doc-wrong: the no-ask rerun-with-answers rule covers triage, whose rerun proposes again | fixed in bfa445b |
| F-02 | Medium | high | no | agent instructions | plugin/skills/triage/SKILL.md:26 | missing-stop: the clean-tree check runs only at the start; a yes in a later turn switches over edits made meanwhile | fixed in 390b96d |
| F-03 | Medium | high | no | correctness | plugin/skills/triage/SKILL.md:30 | unhandled-error: no failure path for a refused switch, a refused commit (a project hook), or a refused switch back | fixed in 390b96d |
| F-04 | Medium | high | no | agent instructions | plugin/skills/triage/SKILL.md:38 | prompt-contradiction: close.md, read in full, adds backlog, manual-action, and rotate rows that the triage forbids after a no | fixed in 9db0703 |
| F-05 | Medium | high | no | correctness | plugin/skills/triage/SKILL.md:28 | edge-path: rows that the active initiative branch already took or changed can be proposed, reworded, or rejected on the default branch | fixed in 08334ce |
| F-06 | Medium | high | no | agent instructions | plugin/skills/triage/SKILL.md:29 | prompt-ambiguity: changes in words with no yes match both the re-propose rule and the end rule; a yes with changes has no rule | fixed in 9db0703 |
| F-07 | Medium | high | no | test quality | evals/triage-empty/scaffold.sh:9 | missing-ac-test: no case for AC-08 with no `roadmap.md` | fixed in 944a0e9 (proven by `triage-no-roadmap` 1.00) |
| F-08 | Medium | medium | no | test quality | evals/triage-no-change/case.yaml:18 | weak-assertion: no grader proves that the approved proposal changes no row | listed, B-192 (an AC-test change is a gate-3 AC-test fix; the verify trace is read) |
| F-09 | Low | medium | no | agent instructions | plugin/skills/triage/SKILL.md:37 | prompt-contradiction: the no-ask proposal keeps a reply line, and start.md points to the interview no-ask form | blocker (fixed in text in 9db0703; the manual check and `triage-no-ask` still end with a reply line) |
| F-10 | Low | medium | no | agent instructions | plugin/skills/triage/SKILL.md:35 | prompt-ambiguity: no rule for a Next row that already names a not-due backlog row | fixed in 7ca2360 |
| F-11 | Low | medium | no | agent instructions | plugin/skills/triage/SKILL.md:27 | prompt-ambiguity: "nothing to triage" ends before the waiting rows are named, and step 3 has no Why | fixed in 08334ce |
| F-12 | Low | low | no | agent instructions | plugin/skills/triage/SKILL.md:57 | prompt-ambiguity: the example question names `main`, not the default branch | fixed in 9db0703 |
| F-13 | Low | low | no | correctness | plugin/skills/triage/SKILL.md:30 | edge-path: a detached HEAD has no branch to switch back to | fixed in 390b96d |
| F-14 | Low | medium | no | documentation quality | docs/commands.md:24 | doc-unclear: when a `(due M-###)` row counts as due differs from the status row | fixed in bfa445b |
| F-15 | Low | high | no | documentation quality | docs/commands.md:24 | doc-missing: the docs do not say that triage changes `## Later` | fixed in bfa445b |
| F-16 | Low | high | no | documentation quality | docs/commands.md:24 | doc-missing: nothing to triage and a no-change yes write nothing, undocumented | fixed in bfa445b |
| F-17 | Low | high | no | documentation quality | README.md:96 | doc-missing: the walkthrough never says when to run triage | fixed in bfa445b |
| F-18 | Low | low | yes | documentation quality | docs/commands.md:32 | doc-unclear: the focus-text rule reads as if triage takes one | listed |
| F-19 | Low | medium | no | test quality | evals/triage-due-rows/case.yaml:37 | false-fail: requires a Next row that names the due B-004, which AC-06 only allows | listed, B-193 (an AC-test change; the verify trace is read) |
| F-20 | Medium | high | no | spec/intent | plugin/references/writers.md:11 | constitution-break: the writers tables let triage write backlog and manual-action rows at close, which D-12 forbids | fixed in fc14366 |
| F-21 | Medium | medium | no | spec/intent | plugin/skills/triage/SKILL.md:39 | ac-not-met: the D-12 `rotate` row in the triage commit is a row no proposal showed, against AC-01 "every other row unchanged" | fixed in b1554f8 (D-13) |
| F-22 | Medium | low | no | correctness | plugin/skills/triage/SKILL.md:30 | edge-path: the second tree check is tied to a switch, so a run on the default branch can overwrite an edit made before the yes | fixed in 30ff202, dcced94 |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-09 | The always-on budget cap goes from 1,000 to 1,100 tok (`scripts/check-budget.ts`, `testing.md` `## Test levels`), so the `triage` description fits; B-191 closes | The user's pick (2026-12-09): the count includes user-only skill descriptions that no session loads, and the cap change reaches no eval case | Shorten the setup, plan, and quick descriptions (reaches about 60 eval cases); a minimal triage line plus a shorter setup description |
| D-10 | The eval runs of M-030 stay under a $60 cap: the 11 new cases once (3 runs for a case under 0.8), the core cases and the reached cases once, with room for fix loops | The user's pick (2026-12-09) | $90 (the new cases at 3 runs); $35 (little room for reruns) |
| D-11 | A `## Next`, `## Later`, or `## Backlog` row that the active initiative branch removed or changed (a row its `plan` took) stays as it is on the default branch: in no proposed row, not rejected, and named as taken by that initiative | The initiative's release merge brings that change, and a triage edit of the same row would conflict at the merge or bring a taken row back (F-05); it extends AC-03's waiting rows to both directions | Propose such rows like any other (a stale or doubled row after the release) |
| D-12 | Of `close.md`, the triage applies only the ending forms; a `rotate` row goes in the triage commit after a yes, and is named in the summary otherwise; a suggested extra is named in the summary, never written | The triage writes `roadmap.md` only as the user approved (AC-02, AC-07: no write after a no or with no way to ask), and a commit of its own would be a second commit (F-04) | Apply all of `close.md` (writes after a no); write no `rotate` row at all (the secret rule wants the row) |
| D-13 | A `rotate` row is a shown addition of the proposal (replaces the rotate clause of M-030.D-12): the yes approves it with the order, so the triage commit holds only approved changes; after a no, no yes, or with no way to ask, the summary names it | AC-01 allows only the approved changes in the commit (F-21), and the secret rule wants the row | The row in the commit unshown (breaks AC-01); never written, only named (drops the secret rule's row) |
| D-14 | The verify eval run takes the 12 `triage-*` cases, the 26 other core cases, and the cheap cases that the `writers.md` roadmap row reaches (`quick-row-next`, `quick-row-partial`, `review-baseline-resume`, `build-close-due`, `quick-route-away`) once; it leaves out `review-baseline` ($6.87) and the 26 non-core cases that only the `start.md` merge-or-switch line reaches | That line only adds triage to the commands that stop only on a merge, so the other commands' paths are unchanged; all 68 reached cases cost about $70, over the D-10 cap; the full suite runs them before the release | All 68 reached cases once (over the cap); the triage cases only (no core run) |

## Learnings

- A session cannot tell a host with no ask tool (`claude -p`) from a long-question text turn: both end the turn with text, so a no-ask rule that drops the reply line did not hold in either run (F-09).
- A git-write grader with `\bmerge\b` also matches the read `git merge-base`; write `merge(?!-base)`, as `quick-row-next` does (B-194).
- The `triage-*` cases cost $0.12 to $0.28 a run: a command that reads one file and makes one commit is cheap to cover broadly.
