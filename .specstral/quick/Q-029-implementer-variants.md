---
id: Q-029
title: implementer variants
type: feature
rigor: lean
status: building
spec_hash: edb3c7ec6efe5e8baf5d81d0fe36bdf7682c26d00b3abeaa83bfe5f716a77c18
ac_test_commits:
  - 64370a118ea4c6e531b051c054704da5c89c5316 edb3c7ec6efe
---

## Spec

The implementer agent tries a probe (a code change that should turn a test red, or an approach it then drops) in the project tree and puts the files back with `git checkout -- <file>` or `git stash`. Such a command matches a user's ask rule such as `Bash(git checkout -- *)`, and an unattended `build` or `quick` stops on a prompt; two real build sessions stopped this way. Q-018 gave the worktree-per-variant rule only to the verifier, the reviewer, the checker, and the test writer. The implementer now follows the same rule: each changed version of the code that a probe needs runs in its own fresh temporary worktree, removed before it returns, and it never puts a changed file back in place in any tree, its own dropped edits included. The code it delivers in the project tree is no version. B-158.

### Acceptance criteria

- AC-01: The prompt lint reports a `variants` error that names `plugin/agents/implementer.md`, when that agent file has no `- Variants:` line or one that differs from the verifier's.
- AC-02: No git command puts a file back in place (`git checkout -- <file>`, `git checkout <rev> <file>`, `git checkout .`, `git restore`, `git stash`, `git reset --hard`), and no temporary worktree of the project is left at the end, when an implementer agent works on a `build`, a `quick`, or a review fix round.

## Route

quick

## Checklist

- [x] AC-01: the prompt lint keeps the implementer's `- Variants:` line equal to the verifier's (rule `variants`)
- [x] AC-02: the implementer runs each probe in its own worktree, never puts a file back in place, and leaves no worktree
- [ ] review
- [ ] verify

## AC tests

- 64370a1: node --test test/lint-prompts.test.ts → 1 failing of 33: Q-029.AC-01, the implementer has no `- Variants:` line equal to the verifier's; AC-02 (eval graders, no paid red run): `no-in-place-revert` red on the implementer in `build-strict` r1 and `review-panel` r1 of `evals/results/v0.17.0-full` (B-158), graders unchanged since

## Blockers

- F-07: the F-01 fix contradicts the goal paragraph, which calls a dropped approach a probe that needs a worktree.
- Gate 3: amend the goal (D-01): a probe is only a change made to watch a test fail or pass; an approach the implementer drops stays in the project tree and is undone with an edit?


## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | medium | no | agent instructions | plugin/agents/implementer.md:30 | prompt-ambiguity: "a trial code change to see a test pass or fail" reads as every implementer attempt in a worktree, against "undo an edit of your own with an edit" for a dropped approach (also the simplicity lens) | fixed in 2412184 |
| F-02 | Low | low | yes | spec/intent | plugin/bin/specstral:1472 | ac-not-met: the `check` tamper issue names `git restore -- <file>` as its next step, which a session could run | listed |
| F-03 | Medium | medium | no | agent instructions | plugin/agents/implementer.md:44 | prompt-contradiction: temporary files go in `.specstral/.local/tmp/`, never system folders, so a probe worktree would sit in the project tree; the line names no `mktemp -d` | fixed in 2412184 |
| F-04 | Low | medium | no | agent instructions | plugin/agents/reviewer.md:19 | prompt-contradiction: "undo an edit of your own with an edit" lets a read-only agent reuse one worktree for two versions, against "a new one per version" | fixed in 2412184 |
| F-05 | Low | low | no | agent instructions | plugin/agents/implementer.md:70 | prompt-ambiguity: `## Done when` does not name a left temporary worktree | fixed in 2412184 |
| F-06 | Low | low | no | agent instructions | plugin/agents/implementer.md:30 | prompt-ambiguity: the command list leaves out `git checkout <rev> <file>` and `git checkout .`, which AC-02 names | fixed in 2412184 |
| F-07 | Medium | medium | no | spec/intent | .specstral/quick/Q-029-implementer-variants.md:14 | ac-not-met: the goal calls a dropped approach a probe that runs in a worktree, while the F-01 fix keeps a dropped attempt in the project tree, undone by an edit | blocker |
