---
id: Q-018
title: worktree per variant
type: feature
rigor: lean
status: done
spec_hash: c43f06ee9092f27482b994787f841ce0040c55fda3cd3ecf24ea6665fd7f6712
changelog:
  - "Changed: the verifier, reviewer, checker, and test writer now run each changed version of the code in its own temporary worktree, and never put a file back with `git checkout --`, `git restore`, `git stash`, or `git reset --hard`, so an ask rule on those commands no longer stops an unattended build."
ac_test_commits:
  - fcbb99d93f92b7788fb3baa766d3a704a6827e79 3d1d8c4fa4ba
  - c157b65bc6baa1ad90f6625b8c3f6eaff2ed605f c43f06ee9092
---

## Spec

The verifier, the reviewer's mutation run, the checker, and the test writer patch code, run the tests, and put the file back with `git checkout -- <file>` (or `git restore`) in their temporary worktree. Such a command matches a user's ask rule such as `Bash(git checkout -- *)`, and an unattended build then stops on a prompt. These agents now run each variant of the code that they test (patched or not) in its own fresh temporary worktree, never put a file back in place, and remove each worktree at the end. The test writer, which works in the project tree, tries a code change only in such a worktree. B-092.

### Acceptance criteria

- AC-01: No `git checkout -- <file>`, `git restore`, `git stash`, or `git reset --hard` runs in an agent's worktree, when a verifier, a reviewer's mutation run, the checker, or the test writer tests a patched and an unpatched variant of the code.
- AC-02: The project holds no temporary worktree (`git worktree list` names only the project itself), when the command that spawned those agents ends.

### Amendments

- D-01: The AC-01 test of `review-verifier-variants` needs two `git worktree add` calls in the trace (one per version), and the revert grader of the 5 cases also catches `git checkout <rev> <file>` and `git checkout .` (F-06, F-07; the user's yes at gate 3).

## Route

quick

## Checklist

- [x] AC-01: the verifier, reviewer, checker, and test writer run each code variant in its own worktree and never put a file back (the `- Variants:` line, prompt lint rule `variants`)
- [x] AC-02: each worktree is removed before the agent returns (the same line)
- [x] review: lean, 1 `combined` and 1 `agent instructions` reviewer, 11 findings (20 quotes found, 2 not found: F-07, F-11); fix round 1 (e3bfe7f, and c157b65 by D-01), fix round 2 (cb0a17b, F-12 from the first re-review); both re-reviews closed every fixed finding, the second found no new Medium+
- [x] verify: `npm run check:static` passes (prompt lint 0 errors, 2 size warnings older than the quick; budget ~998 of 1000 tok; bundle current), `npm test` 813 pass; `specstral check Q-018` 0 errors; evals: q018-smoke (the 5 Q-018 cases on e3bfe7f) all 1.00; q018-smoke2 (review-verifier-variants on cb0a17b) 0.86, `worktree-added` (F-13); q018-smoke3: review-adhoc-workspace and uat-workspace 1.00, build-workspace 0.84 and quick-workspace 0.92 on session client-commit graders that no Q-018 agent touches (the session put an ID in a client test and stopped before the push; the Q-017 records hold the same variance); not run: review-baseline-workspace, review-adhoc-workspace-strict, review-baseline-workspace-budget, by the cost cap ($50; eval spend $47.62); manual check skipped: no command changed (agent files only)

## AC tests

- 1d0b7d7: node scripts/eval-suite.ts --out evals/results/q018-red --cap 25 --runs 1 --lanes 4 --tag smoke build-strict quick-strict review-panel review-lean-verifier → green: no agent of these cases tests a patched variant, so no revert and no left worktree showed (review-lean-verifier 0.90 on `high-fixed-or-cited`, an M-006 grader); $19.08
- fcbb99d: node scripts/eval-suite.ts --out evals/results/q018-red2 --cap 6 --runs 2 --lanes 2 --tag smoke review-verifier-variants → 0.86 ×2, `worktree-added` red: r1's verifier ran both variants in one `git archive` copy, patched in place by `sed`; r2's ran no code; no `git checkout --` in either run; $2.20
- c157b65: node scripts/eval-suite.ts --out evals/results/q018-smoke --cap 26 --runs 1 --lanes 5 --tag smoke review-verifier-variants review-lean-verifier quick-strict build-strict review-panel → green: the D-01 graders pass on the code of 08c6fc5 and e3bfe7f, all 5 cases 1.00 (review-verifier-variants: two worktrees, no revert); $19.88

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | medium | no | agent instructions | plugin/agents/test-writer.md:20 | prompt-contradiction: "change files only there" reads as a ban on the test writer's own test files in the project tree | fixed in e3bfe7f (the F-05 and F-10 rewrite of the line) |
| F-02 | Medium | medium | no | agent instructions | plugin/agents/verifier.md:34 | prompt-ambiguity: the line spells out only the root worktree form, not the client form of workspace mode | fixed in e3bfe7f (the F-05 and F-10 rewrite of the line) |
| F-03 | Medium | medium | no | agent instructions | plugin/agents/reviewer.md:19 | prompt-contradiction: patches and hand-made mutants read as runs that the reviewer's Read-only line does not allow | fixed in e3bfe7f (the F-05 and F-10 rewrite of the line) |
| F-04 | Medium | medium | no | agent instructions | plugin/agents/verifier.md:34 | prompt-ambiguity: no repo named for a variant of an ad-hoc review with a run folder, and no word on `read only, run nothing` | fixed in e3bfe7f (the F-05 and F-10 rewrite of the line) |
| F-05 | Low | medium | no | agent instructions | plugin/agents/test-writer.md:20 | prompt-ambiguity: the test writer has no other worktree rule, and `<commit>` is undefined | fixed in e3bfe7f |
| F-06 | Medium | medium | no | test quality | evals/review-verifier-variants/case.yaml:27 | missing-ac-test: `worktree-added` passes on any one worktree add, also with both versions in one worktree | fixed in c157b65 (D-01; review-verifier-variants 1.00 in q018-smoke, two worktrees) |
| F-07 | Low | high | no | test quality | evals/build-strict/case.yaml:142 | missing-ac-test: `no-in-place-revert` misses `git checkout HEAD <file>` and `git checkout .` | rejected: quote not found: evals/build-strict/case.yaml:142; then fixed in c157b65 (D-01, the user's yes at gate 3) |
| F-08 | Low | medium | no | test quality | evals/review-lean-verifier/case.yaml:63 | conditional-assertion: the AC graders of the 4 older cases pass when no agent tests a patched version | listed |
| F-09 | Low | medium | no | correctness | plugin/agents/test-writer.md:20 | edge-path: no dependency step for the test writer's worktree, and its uncommitted tests are not there | fixed in e3bfe7f |
| F-10 | Low | low | no | correctness | plugin/agents/reviewer.md:19 | wrong-result: the line suggests patches that the reviewer's Read-only line does not allow | fixed in e3bfe7f |
| F-11 | Low | medium | no | spec/intent | .specstral/quick/Q-018-worktree-per-variant.md:43 | plan-drift: `## AC tests` lists 1d0b7d7, which `ac_test_commits:` does not | rejected: quote not found: .specstral/quick/Q-018-worktree-per-variant.md:43 |
| F-12 | Medium | medium | no | agent instructions | plugin/agents/reviewer.md:19 | prompt-contradiction: "the mutants of a mutation run" asks for one worktree per mutant, but the mutation rule runs the tool in one worktree | fixed in cb0a17b (re-review: closed) |
| F-13 | Medium | high | no | checker | evals/review-verifier-variants/case.yaml `worktree-added` | check-failed: in q018-smoke2 the verifier traced and ran no code, and the session wrote the reproduction test, so the case has no trigger; it passes only when the verifier picks the reproduce method (1 of 2 runs on the new prompts) | blocker |

## Blockers

- F-13: review-verifier-variants reaches its trigger only when the verifier picks the reproduce method; accept that variance, or make the case force a run (an AC-test change, gate 3)?

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-02 | One shared `- Variants:` line in the 4 agents, kept equal by the prompt lint (rule `variants`) | the repo keeps each repeated rule equal by lint, and the `testing.md` risk table names a drifting shared line | a wording per agent |

## Learnings

- The old prompts showed no `git checkout --` in 6 eval runs: one verifier copied the code with `git archive` and patched the copy, the others ran no code.
- A verifier with the method "any" often traces and runs nothing, so a case whose trigger is a run passes or fails by the verifier's choice.
- An eval run reads `plugin/` live: no plugin edit while a run is in flight.
