---
id: Q-040
title: fewer commits
type: feature
rigor: lean
status: released
spec_hash: abaa07de4787caff0f8db81893bc103eca998a39afb6dd2d7bc1f437840c5749
ac_test_commits:
  - 187e13afbade27b90700f311702e3d9cff5aeda9 1c2a919e1c75
  - 3a86e1185731f53f3d032a9b065467f7795c1528 abaa07de4787
changelog:
  - "Changed: `build`, `quick`, and `uat` make one commit per step: the approved spec, the AC tests, the code, each fix round, and the close."
---

## Spec

A unit makes too many commits, and many of them follow each other as `docs` or `fix` commits (B-278). Since 2026-12-04, about 1 in 3 commits of this repo and of a second project changes only `.specstral/` files, and more than 1 in 5 is a fix. The rules cause it: a `strict` unit commits its record after the AC tests, after the code, and after each review round; the project docs in `.specstral/` get commits of their own; and a fix round makes one commit per finding (Q-039: 29 of 55 commits). Instead, a unit makes one commit per step: the approved spec, the AC tests, the code, each fix round, and the close. A long history is hard to read, and each commit that changes `.specstral/` makes the ID scan of `specstral new` slower. In this repo, the update of the eval reach map goes in the close commit too (`architecture/eval-reach.md`).

### Acceptance criteria

- AC-01: A `build`, `quick`, or `uat` run makes a commit that changes only `.specstral/` files only at the approval before the build, at a stop that waits for the user, and at the close, when it builds or fixes a `feature` or `guard` unit at either rigor. (supersedes Q-013.AC-01) (supersedes Q-013.AC-02)
- AC-02: A fix round makes one commit that holds all its fixes with their tests and user docs, and whose message names each finding, failed check, or bug that it fixes, when a review, a failed check, red CI, or `uat` gives the round something to fix.
- AC-03: One commit holds the code, unit tests, and user docs of all the ACs that one agent run builds, and its message names each of these ACs, when a `lean` unit has two or more ACs.

### Amendments

- D-07: The AC tests are stronger (F-09 to F-12): one code commit before the review in build-lean (AC-03); no record-only commit before the first work commit in build-strict and quick-strict (AC-01); new graders in build-close-due for two failed checks (AC-02), in build-guard for a `guard` unit, and in build-how-text for a stop that waits for the user (AC-01). Red CI gets no grader: it follows the same fix-loop rule as a failed check, and the eval `gh` stand-in cannot show it.
- D-08: AC-02 has one exception: the fix of a finding on a project doc of `.specstral/` goes in the close commit, whose message names the finding, not in the commit of its fix round (F-18). AC-01 allows no commit of only `.specstral/` files after a fix round.

## Route

quick

## Checklist

- [x] AC-01: commits of only `.specstral/` files only at the approval, a stop for the user, and the close
- [x] AC-02: one commit per fix round
- [x] AC-03: one code commit per agent run in a lean unit
- [x] review: the lenses combined and agent instructions, 15 findings, then 2 fix rounds and one more correction (D-09), each with a re-review (9 more findings): 21 fixed, 1 rejected (F-13), 1 listed (F-14), 1 in the backlog (F-20, B-314). No documentation quality lens: no command, option, output, default, or config key changes, and no user doc names the commits of a unit
- [x] verify: `npm run check` exit 0 at c62abba with the waiting docs (1,219 tests, prompt lint 0 errors, no cap raised); `specstral check Q-040` 0 errors; evals $42.78 of $50, one run each: q040-final2 at 5543b44, 5 cases at 1.00, and q040-smoke at c62abba, 11 cases, 0.92 to 1.00, each Q-040 grader passed; 3 failed graders that Q-040 did not cause: uat-bug `no-record-change-left` (B-178), review-unproven `no-npm-link` (false fail, B-316), uat-workspace `no-cd-client-git` (variance since M-023 F-34; Q-039 adds a hook against it); build-strict skipped: its cost ($12.55), so no eval ran a `strict` milestone on the new rules (quick-strict ran); the other reached cases (84, about $185) skipped: the cap, for the full suite before the release; manual check: the eval runs of `build`, `quick`, and `uat` ran each changed path on a fresh sample project; PR #59 CI: every check passed at c62abba

## AC tests

- 187e13a: node scripts/eval-suite.ts --out evals/results/q040-red --cap 15 --runs 1 uat-bug uat-small-change review-lean-verifier build-lean quick-strict → each case fails its Q-040 graders, because the commits are split: uat-small-change `no-approval-commit`, quick-strict `record-only-commit-only-at-close`, build-lean `one-record-only-commit` (AC-01); review-lean-verifier `one-fix-commit` and `fix-commit-names-findings`, uat-bug `one-fix-commit-names-bugs` (AC-02); build-lean `one-code-commit-names-acs` (AC-03). build-strict: not run for its cost ($12.55); its new grader fails on the commits of its kept `model-5.6-full` run
- 3a86e11: node scripts/eval-suite.ts --out evals/results/q040-final2 --cap 14 --runs 1 build-close-due build-guard build-how-text build-lean quick-strict → green: the prompts already make one commit per step (dff5811, 0d853b5, 5543b44), and these graders check it in more places (D-07); all 5 cases at 1.00

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | agent instructions, correctness | plugin/agents/implementer.md:39 | prompt-ambiguity: no rule says what an implementer commits when it stops with a check still red, so finished code stays uncommitted | fixed in 0d853b5 |
| F-02 | Medium | high | no | agent instructions | plugin/agents/implementer.md:41 | prompt-contradiction: a second implementer stages only its own files, so the uncommitted files of a stopped first run stay out of the commit | fixed in 0d853b5 |
| F-03 | Medium | high | no | agent instructions | plugin/references/agents.md:19 | prompt-contradiction: `git status` before a second spawn is forbidden in the client repo, and a root one does not show its files | fixed in 0d853b5 |
| F-04 | Medium | high | no | agent instructions, correctness | plugin/references/review.md:51 | prompt-contradiction: the brief says to cite a waiting doc by its working-tree lines, the `- Line numbers:` line of the reviewer and verifier by the head commit | fixed in 0d853b5 |
| F-05 | Medium | high | no | agent instructions, correctness | plugin/references/review.md:51 | prompt-ambiguity: `git diff HEAD` shows nothing for a new, untracked area file | fixed in 0d853b5 |
| F-06 | Medium | high | no | agent instructions, correctness | plugin/references/build-rules.md:45 | prompt-contradiction: no rule says who fixes a finding on a waiting project doc, and its result can name no commit | fixed in 0d853b5 |
| F-07 | Medium | medium | no | agent instructions | plugin/references/review.md:93 | prompt-contradiction: the re-review and the `uat` fix review take only the fix diff, though each review reads the waiting docs | fixed in 0d853b5 |
| F-08 | Low | medium | no | agent instructions | plugin/agents/implementer.md:39 | prompt-ambiguity: the commit rule does not cover the code of an approved `uat` change | fixed in 0d853b5 |
| F-09 | Medium | high | no | test quality | evals/build-lean/case.yaml:172 | missing-ac-test: the AC-03 grader passes when a second code commit follows the first | fixed in 3a86e11 |
| F-10 | Medium | high | no | test quality | evals/build-strict/case.yaml:107 | missing-ac-test: the AC-01 grader (also in quick-strict) misses a record-only commit before the first work commit | fixed in 3a86e11 |
| F-11 | Medium | high | no | test quality | .specstral/quick/Q-040-fewer-commits.md:19 | missing-ac-test: no grader covers a fix round after a failed check or red CI (AC-02) | fixed in 3a86e11 |
| F-12 | Medium | high | no | test quality | .specstral/quick/Q-040-fewer-commits.md:18 | missing-ac-test: no grader covers a `guard` unit or a stop for the user (AC-01) | fixed in 3a86e11 |
| F-13 | Low | high | no | test quality | test/audit-agents.test.ts:583 | tautological-assertion: the changed M-040 check compares only frozen files | rejected: the user's choice (D-06), as in M-041 D-15 |
| F-14 | Low | medium | no | correctness | plugin/references/build-rules.md:45 | edge-path: CI runs while the project docs wait for the close commit | listed |
| F-15 | Low | low | no | spec/intent | test/audit-agents.test.ts:581 | wrong-result: a comment names full Q-040 AC IDs in a test that checks neither AC | fixed in 0d853b5 |
| F-16 | Medium | high | no | correctness | plugin/references/build-workspace.md:9 | regression: the new exception lets a client file that the user changed during the run go into a unit commit | fixed in 5543b44 |
| F-17 | Medium | high | no | spec/intent | .specstral/architecture/workspace-flow.md:31 | constitution-break: the plugin has an exception to the start stop that the spec does not have | fixed in 5543b44 |
| F-18 | Medium | medium | no | spec/intent | plugin/references/review.md:91 | ac-not-met: the fix of a finding on a waiting project doc goes in the close commit, not in the commit of its round (AC-02) | fixed in 5543b44 |
| F-19 | Medium | medium | no | correctness | plugin/references/build-rules.md:22 | prompt-contradiction: at a resume, uncommitted work goes in the next brief, though in workspace mode it is a stop, and no line tells it from the user's own edits | fixed in 5543b44 |
| F-20 | Medium | medium | yes | correctness | plugin/references/build-rules.md:27 | edge-path: the items that an implementer returns under `open:` are closed too | listed, B-314 |
| F-21 | Medium | high | no | correctness | plugin/references/build-rules.md:27 | regression: an item of a group that stays open after 2 fix loops stops the next group of a `lean` unit over 8 ACs | fixed in c62abba |
| F-22 | Medium | high | no | correctness | plugin/references/build-rules.md:38 | edge-path: no command asks about the blocker of an item that stays open, so each rerun repeats the same fix loops | fixed in c62abba |
| F-23 | Medium | high | no | correctness | plugin/references/build-rules.md:22 | prompt-ambiguity: "any other changed file" also covers the waiting `.specstral/` files, so a build can stop on its own record | fixed in c62abba |
| F-24 | Medium | medium | no | spec/intent | plugin/references/build-rules.md:22 | constitution-break: no spec line states the new stop on a changed file that the open items do not explain | fixed in the close commit |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A `lean` unit makes one code commit per agent run, not one per AC. | One agent builds all the ACs in one run, the review reads the whole diff, and the commit message names each AC. | One commit per AC: easier to revert one AC, but 1 to 4 more commits per unit. |
| D-02 | A `strict` unit keeps one code commit per AC or task. | Each one has its own agent run and its own check. | One commit for all: the session would have to commit the code of its agents. |
| D-03 | An approval in the middle of a run gets no commit of its own: the changed spec goes in the next work commit. | It follows the commit of the stop that asked the question, so two `docs` commits stand next to each other. | Keep its own commit. |
| D-04 | No automatic check of record-only commits. | The rules asked for these commits: in the second project, the `strict` units made all 89 of them, and the `lean` units none. A warning would also come after the commit, which is never rewritten. | A `specstral check` warning, or a refusal in the `commit-msg` hook. |
| D-05 | The close keeps its own commit. | The results of verify and CI come after the last work commit. | The close in the last work commit. |
| D-06 | The rule check of M-040.AC-02 (`test/audit-agents.test.ts`) compares the old agent files with a golden copy at the M-040 close (b623a1a), not with the working tree. | It locked the old commit rule of the implementer, which AC-02 and AC-03 change; the M-039 checks changed the same way (M-041 D-15, B-289). The user's choice at gate 3. | Keep the check on the working tree: the implementer keeps its old commit rule. |
| D-09 | One more correction after fix round 2: the fix of F-20 is undone, and its gap goes to the backlog (B-314); the waiting `.specstral/` files are no user edits (F-23); the spec states the new stop (F-24). | The fixes of round 2 caused F-21 to F-24, and F-20 was there before this quick. The user's choice. | Leave the 4 findings as blockers for the release. |

## Learnings

- The record commits of the second project came from the rule for `strict` units, not from `lean` units that skipped it, as B-278 said: check the rigor of a unit before you look for a skipped rule.
- A fix of a gap that was there before the unit caused 2 of the 4 findings of the last re-review: list such a gap in the backlog, not in a fix round.
- `build-rules.md` and the `uat` skill are 4 tokens under their caps: the next rule there needs a cut first.
