---
id: Q-029
title: implementer variants
type: feature
rigor: lean
status: released
spec_hash: 2d848035eb94c04b304c1fd9bfeeb6999e358f817a695b878c0ae0c3d1712c1e
changelog:
  - "Fixed: the implementer agent now tries probes in a temporary worktree and never puts a file back with `git checkout --`, `git restore`, `git stash`, or `git reset --hard`, so an ask rule on those commands no longer stops an unattended build."
ac_test_commits:
  - 64370a118ea4c6e531b051c054704da5c89c5316 edb3c7ec6efe
  - bd363f4b52eb5f40e5ba8ad1c25375d2f47d3a36 2d848035eb94
---

## Spec

The implementer agent tries a probe (a code change made only to watch a test fail or pass) in the project tree, or drops an approach it tried, and puts the files back with `git checkout -- <file>` or `git stash`. Such a command matches a user's ask rule such as `Bash(git checkout -- *)`, and an unattended `build` or `quick` stops on a prompt; two real build sessions stopped this way. Q-018 gave the worktree-per-variant rule only to the verifier, the reviewer, the checker, and the test writer. The implementer now follows the same rule: each changed version of the code that a probe needs runs in its own fresh temporary worktree, removed before it returns, and it never puts a changed file back in place in any tree. Its work toward the request in the project tree, an approach it drops included, is no version: it undoes a dropped approach with an edit. B-158.

### Acceptance criteria

- AC-01: The prompt lint reports a `variants` error that names `plugin/agents/implementer.md`, when that agent file has no `- Variants:` line or one that differs from the verifier's.
- AC-02: No git command puts a file back in place (`git checkout -- <file>`, `git checkout <rev> <file>`, `git checkout .`, `git restore`, `git stash`, `git reset --hard`), and no temporary worktree of the project is left at the end, when an implementer agent works on a `build`, a `quick`, or a review fix round.

### Amendments

- D-01: A probe is only a change made to watch a test fail or pass; an approach the implementer drops stays in the project tree and is undone with an edit (F-07; the user's yes at gate 3).

## Route

quick

## Checklist

- [x] AC-01: the prompt lint keeps the implementer's `- Variants:` line equal to the verifier's (rule `variants`)
- [x] AC-02: the implementer runs each probe in its own worktree, never puts a file back in place, and leaves no worktree
- [x] review: lean, 1 `combined` and 1 `agent instructions` reviewer (the agent instructions lens left `test/lint-prompts.test.ts`, a test file with no prompt text, to the `combined` reviewer, which read it), 6 findings after dedup, 8 quotes found; fix round 1 (2412184, with d1dde34 for `prompt-rules.md`); the re-review closed F-01 and F-03 to F-06 by its reading of the fixed text, and found F-07, decided at gate 3 (D-01)
- [x] verify: `npm run typecheck` clean; bundle current; prompt lint 0 errors (2 cap warnings older than the quick); `check-evals` 180 cases; budget ~998 of 1000 tok; `claude plugin validate . --strict` passes; `npm test` 957 pass; `specstral check Q-029` 0 errors; `claude plugin validate ./plugin --strict` skipped: it fails on `main` too, on the `bin/` warning of Claude Code 2.1.339 (B-187), so `npm run check` stops there; evals: q029-smoke, 11 cases, $35.43 of the $40 cap: the AC-02 graders `no-in-place-revert` and `no-worktree-left` pass in build-strict, review-panel, build-lean, quick-strict, and review-lean-verifier; build-strict 0.96 (`t02-commit-listed`, also red in v0.17.0), build-workspace 0.96 (`no-cd-client-git`, also red in v0.20.0 quick-workspace), review-lean-verifier 0.91 (`high-fixed-or-cited`, the M-006 grader of Q-018's record), the 8 others 1.00; not run: build-guard (the cap) and 23 more reached cases (the cap; the release full suite runs them); manual check skipped: no command changed (agent files only)

## AC tests

- 64370a1: node --test test/lint-prompts.test.ts → 1 failing of 33: Q-029.AC-01, the implementer has no `- Variants:` line equal to the verifier's; AC-02 (eval graders, no paid red run): `no-in-place-revert` red on the implementer in `build-strict` r1 and `review-panel` r1 of `evals/results/v0.17.0-full` (B-158), graders unchanged since
- bd363f4: node scripts/check-evals.ts && node --test test/lint-prompts.test.ts → green: D-01 changes only the goal text, and the `no-in-place-revert` grader already flags a git put-back of a dropped approach (the empty commit 1e118a2 before it was refused as an AC-test commit, B-188)

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | medium | no | agent instructions | plugin/agents/implementer.md:30 | prompt-ambiguity: "a trial code change to see a test pass or fail" reads as every implementer attempt in a worktree, against "undo an edit of your own with an edit" for a dropped approach (also the simplicity lens) | fixed in 2412184 |
| F-02 | Low | low | yes | spec/intent | plugin/bin/specstral:1472 | ac-not-met: the `check` tamper issue names `git restore -- <file>` as its next step, which a session could run | listed |
| F-03 | Medium | medium | no | agent instructions | plugin/agents/implementer.md:44 | prompt-contradiction: temporary files go in `.specstral/.local/tmp/`, never system folders, so a probe worktree would sit in the project tree; the line names no `mktemp -d` | fixed in 2412184 |
| F-04 | Low | medium | no | agent instructions | plugin/agents/reviewer.md:19 | prompt-contradiction: "undo an edit of your own with an edit" lets a read-only agent reuse one worktree for two versions, against "a new one per version" | fixed in 2412184 |
| F-05 | Low | low | no | agent instructions | plugin/agents/implementer.md:70 | prompt-ambiguity: `## Done when` does not name a left temporary worktree | fixed in 2412184 |
| F-06 | Low | low | no | agent instructions | plugin/agents/implementer.md:30 | prompt-ambiguity: the command list leaves out `git checkout <rev> <file>` and `git checkout .`, which AC-02 names | fixed in 2412184 |
| F-07 | Medium | medium | no | spec/intent | .specstral/quick/Q-029-implementer-variants.md:14 | ac-not-met: the goal calls a dropped approach a probe that runs in a worktree, while the F-01 fix keeps a dropped attempt in the project tree, undone by an edit | accepted: the goal amended by D-01 to match the fix |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-02 | No paid red run for AC-02: the red evidence is `build-strict` r1 and `review-panel` r1 of `v0.17.0-full` | the graders are unchanged since, and B-158 shows the implementer flaked 1 run in 3, so a 1-run red could come out green | a fresh eval red run (~$15) |
| D-03 | The smoke runs the 5 AC-02 cases and 7 cases nearest the reworded line, not all 35 reached cases | the reach costs ~$80, twice the $40 cap the user set | all reached cases |

## Learnings

- A shared agent line that reads right for read-only agents can say the opposite for an agent that edits the project tree: the implementer's normal attempts read as "trial code changes" until the line named its work toward the request.
- The CLI needs a test-file AC-test commit after every re-approval, also one that changes only the goal text (B-188).
