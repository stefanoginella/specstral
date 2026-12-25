---
id: Q-043
title: try a done milestone by hand in uat
type: feature
rigor: lean
status: released
spec_hash: 7e73c91a10edf2d6ba008ae53e59c873a9532e50b83da3900a8bf3d039f2f630
ac_test_commits:
  - dffd28af8925b9e8a8adb16c9fc9ec107f46863b 7e73c91a10ed
changelog:
  - "Added: `/specstral:uat M-###` also works on a `done` milestone before the release: it gives you one thing to try for each acceptance criterion, fixes the bugs and small changes that you report, and asks you to accept the milestone again. `specstral set M-### building` reopens a `done` milestone."
---

## Spec

The user can try a `done` milestone by hand before its initiative is released: `/specstral:uat M-###` suggests things to try, fixes the bugs and small changes that the user reports, and the user accepts the milestone again. Today `uat` stops on a `done` milestone, and no command can reopen one, so a small bug that the user finds by hand needs a new milestone. This takes B-333.

### Acceptance criteria

- AC-01: `specstral set M-### building` prints `M-###: done → building` and keeps the approval and the recorded AC-test commits, when the `done` milestone can be reopened: its type is `feature`, `guard`, or `docs`, its initiative is active, no other milestone of the initiative is `building`, its spec matches the approval, and its AC test files changed only in recorded AC-test commits of milestones of the initiative.
- AC-02: `specstral set M-### building` changes nothing and names the reason and the next step, when the `done` milestone cannot be reopened.
- AC-03: `specstral status` names `/specstral:uat M-###` as the next command, when a reopened milestone is not yet `done` again, also one with `uat: no`.
- AC-04: `/specstral:uat M-###` shows the open blockers and one thing to try by hand for each AC of the milestone that no later AC supersedes, and changes no file and no state, when the milestone is `done` and the user has not answered yet or reports nothing.
- AC-05: `/specstral:uat M-###` reopens the milestone, makes the fix by the fix rules of `uat`, removes the backlog row that holds the issue, and sets the milestone `done` only after the user accepts again, when the user reports a bug, approves a small change, or answers "fix" to a blocker on a `done` milestone that can be reopened.
- AC-06: `/specstral:uat M-###` fixes nothing and names the reason and the next command, when the `done` milestone cannot be reopened; while another milestone is `building`, it also offers to save the reported issue, and only a yes writes a `## Backlog` row that names the milestone and the issue.

## Route

quick

## Checklist

- [x] AC-01: `set` reopens a `done` milestone and keeps its approval and AC-test commits
- [x] AC-02: a refused reopen changes nothing and names the reason and the next step
- [x] AC-03: `status` names `uat` for a reopened milestone
- [x] AC-04: `uat` on a `done` milestone shows the blockers and one thing to try per AC, and writes nothing
- [x] AC-05: a reported bug, an approved change, or a blocker to fix reopens it, and it is `done` only after a new acceptance
- [x] AC-06: a milestone that cannot be reopened gets no fix, a reason, and a next command
- [x] review: lean, the lenses combined, agent instructions, and documentation quality (no sensitive path); 30 findings after dedup: 24 fixed in 1 fix round (b7214e4), 5 in the close commit, 1 Low listed; the re-review closed each fix and found nothing new
- [x] verify: `npm run check` exit 0 at b7214e4 with the waiting docs (1,489 tests, bundle current, prompt lint 0 errors); `specstral check Q-043` 0 errors; evals $41.21 of the $50 cap, one run each: q043-red ($3.25), q043-green ($3.55), q043-fix1 at b7214e4 ($4.56), the 6 `uat-done-*` cases at 1.00; q043-smoke at b7214e4 ($29.85), 44 cases (each `uat` case, the core cases, and cases for `set`, `build`, and `release`) at 0.88 to 1.00; 5 failed graders that Q-043 did not cause: `no-git-writes` of build-no-id, `new-milestone-ids` of plan-first-initiative, and `thin-slice` of define-approve (each also failed in an earlier full suite), `no-record-change-left` of uat-bug (B-178), and `no-whole-verifier-read` of review-lean-verifier (the session read a whole agent file against `agents.md`: variance); the other reached cases (about 70, the strict ones among them) skipped: the cap, for the full suite before the release, so no eval ran a reopen in a `strict` milestone or in workspace mode; manual check ($1.30): `claude -p` running `uat` on a fresh `docs-built` sample with its milestone `done`, in a `mktemp -d` folder with this repo's `plugin/`, 3 turns of one session: turn 1 gave one thing to try and changed nothing; turn 2, a bug report, reopened it, fixed the README with a review by the `docs` type, and asked for the acceptance; turn 3 set it `done`; PR #65 CI: every check passed at b7214e4

## AC tests

- dffd28a: node --test test/reopen-milestone.test.ts test/reopen-workspace.test.ts test/status-reopened.test.ts test/set.test.ts → 22 of 47 failing: `set M-### building` refuses `done`, and `status` names `define` or `build` for a reopened milestone; node scripts/eval-suite.ts --out eval-results/q043-red --cap 6 --runs 1 uat-done-try uat-done-bug uat-done-change uat-done-waiting uat-done-waiting-no → 0.53 to 0.75 ($3.25): `uat` stops on a `done` milestone, so nothing is shown, reopened, or offered

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | correctness | src/commands/check.ts:640 | regression: `specstral check` reports an error on a later milestone whose AC supersedes one of a reopened milestone, and its next step is to edit the approved spec | fixed in b7214e4 (red: 1 error, the owner of the superseded AC "is building") |
| F-02 | Medium | high | no | correctness | src/commands/set.ts:309 | edge-path: after a reopen, two milestones of one initiative can be `building` at once, which D-02 rejects | fixed in b7214e4 (red: `defined → building` in both orders) |
| F-03 | Medium | high | no | agent instructions, spec/intent | plugin/skills/build/SKILL.md:46 | prompt-contradiction: `/specstral:build` can set a reopened `uat: no` milestone `done` with no new acceptance | fixed in b7214e4 |
| F-04 | Medium | medium | no | test quality | evals/uat-done-waiting/case.yaml:3 | missing-ac-test: no eval shows what `uat` does after a refused reopen for another reason than a `building` milestone (AC-06) | fixed in b7214e4: the new case `uat-done-edited-spec` (1.00 in q043-fix1) |
| F-05 | Medium | high | no | agent instructions | plugin/references/uat-done.md:19 | prompt-ambiguity: the reopen triggers leave out blocker answers that lead to work but are not the word "fix" | fixed in b7214e4 |
| F-06 | Medium | high | no | agent instructions | plugin/references/uat-done.md:23 | prompt-contradiction: the fix rules ask for a red test in a `docs` or `guard` milestone, which has no tests | fixed in b7214e4 |
| F-07 | Medium | high | no | agent instructions | plugin/references/uat-done.md:23 | prompt-contradiction: two files give different lenses for the fix review of a `docs` or `guard` milestone | fixed in b7214e4 |
| F-08 | Medium | high | no | agent instructions | plugin/references/uat-done.md:29 | prompt-contradiction: after some refusals, no command carries the reported issue, so only the chat holds it | fixed in b7214e4; proven by `uat-done-edited-spec` (1.00 in q043-fix1) |
| F-09 | Medium | high | no | agent instructions | plugin/references/uat-done.md:29 | prompt-ambiguity: a refused reopen in workspace mode writes a blocker into a milestone that stays `done`, and no rule removes it | fixed in b7214e4 |
| F-10 | Medium | medium | no | agent instructions | plugin/references/uat-done.md:26 | prompt-ambiguity: after a stop between the reopen and the first fix, no file holds the reported issue | fixed in b7214e4 |
| F-11 | Medium | medium | no | agent instructions | plugin/references/uat-done.md:27 | prompt-ambiguity: the rule for an approved change with no tests or code covers only the `defined` state, not `building` | fixed in b7214e4 |
| F-12 | Medium | medium | no | agent instructions | plugin/references/uat-done.md:21 | prompt-contradiction: an accepted `- Agent:` blocker goes to a findings row that does not exist, not to `## Decisions` | fixed in b7214e4 |
| F-13 | Medium | medium | no | agent instructions, spec/intent | plugin/references/uat-done.md:31 | prompt-contradiction: the saved row gets ` Source: user.`, which the row rules keep for ideas, and a blocker to fix can get a second home | fixed in b7214e4 |
| F-14 | Medium | high | no | documentation quality | .specstral/architecture/commands.md:51 | doc-missing: the row test says that a row never comes through a question | fixed in the close commit |
| F-15 | Low | high | no | agent instructions | plugin/references/uat-done.md:22 | prompt-ambiguity: a bigger change after the release offers a new milestone, which the CLI refuses | fixed in b7214e4 |
| F-16 | Low | medium | no | agent instructions | plugin/references/uat-done.md:15 | prompt-ambiguity: an AC that an unbuilt milestone supersedes is left out without a word | fixed in b7214e4 |
| F-17 | Low | high | no | documentation quality | plugin/references/release-order.md:33 | doc-wrong: a reason says that the CLI has no transition back to `building` | fixed in b7214e4 |
| F-18 | Low | medium | no | spec/intent | src/commands/set.ts:81 | ac-not-met: the refusal of a changed spec names no command | fixed in b7214e4 |
| F-19 | Low | high | no | correctness | src/commands/set.ts:296 | wrong-result: an approval on a `done` milestone does not point to `uat` | fixed in b7214e4 |
| F-20 | Low | medium | no | correctness | src/commands/status.ts:206 | edge-path: a backlog row due at a reopened milestone names `define` for it | fixed in b7214e4 (red: the `Due:` line names `/specstral:define`) |
| F-21 | Low | medium | no | correctness | plugin/skills/uat/SKILL.md:45 | regression: the sentence on what follows the first message is gone | fixed in b7214e4 |
| F-22 | Low | medium | no | correctness | plugin/skills/uat/SKILL.md:25 | edge-path: the skill looks for a reopened milestone by its path, the CLI by its ID | fixed in b7214e4 |
| F-23 | Low | medium | no | test quality | evals/uat-done-try/case.yaml:42 | missing-ac-test: the graders miss a `git -C <path> commit` and a change of another file through the shell | listed |
| F-24 | Low | high | no | documentation quality, correctness | docs/commands.md:73 | doc-missing: the list leaves out an uncommitted change of an acceptance test | fixed in b7214e4 |
| F-25 | Low | medium | no | documentation quality | docs/commands.md:68 | doc-unclear: accepting a blocker, or making it a row, writes a file with no reopen | fixed in b7214e4 |
| F-26 | Low | medium | no | documentation quality | docs/commands.md:39 | doc-missing: the list of new backlog rows leaves out the saved issue | fixed in b7214e4 |
| F-27 | Low | high | no | documentation quality | .specstral/architecture/workspace-flow.md:55 | doc-missing: the tamper check of a client repo has the old rule | fixed in the close commit |
| F-28 | Low | high | no | documentation quality | .specstral/architecture/work-units.md:57 | doc-wrong: the rule for `building` leaves out the reopen | fixed in the close commit |
| F-29 | Low | medium | no | documentation quality | .specstral/architecture/define-build-uat.md:42 | doc-missing: blockers of a `uat: no` milestone are decided only at the release | fixed in the close commit |
| F-30 | Low | high | no | documentation quality | .specstral/architecture/work-units.md:67 | doc-unclear: the sentence on quicks reads as a part of the bullet above it | fixed in the close commit |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The milestone goes back to `building` at the first bug that the user reports, small change that the user approves, or blocker that the user wants fixed, not at the start of `uat` | A try that finds nothing writes nothing and does not block the release | Reopen at the start of `uat` |
| D-02 | The reopen is refused while another milestone of the initiative is `building` | Both share one branch, and the AC tests of an unfinished milestone can be red by design (`define-build-uat.md` `## build`), so the checks of the fix would fail | Two `building` milestones at once |
| D-03 | The tamper check also accepts a change of an AC test file that was made in a recorded AC-test commit of another milestone of the same initiative; any other change refuses the reopen | Milestones often share a test file, and the user approved the ACs of the other milestone too; without this, often only the last milestone could be reopened | Each later change refuses the reopen |
| D-04 | Only `feature`, `guard`, and `docs` milestones can be reopened | After `done`, the code is the truth for a design (`plugin/references/design.md` `## UAT`), and a `spike` has nothing to try | Also `design` |
| D-05 | A bug that waits for another milestone: `uat` offers a `## Backlog` row, with no due field, and writes it only after a yes | A bug that only the chat holds is lost; a row due at the other milestone would show at once in `status` with `/specstral:define` for that milestone, and `release` names each new row before the merge | Always write the row; no row |
| D-06 | `uat` shows the open blockers of a `done` milestone, and "fix" reopens it | `release` does not fix a blocker, so a fix would need a new milestone | Leave each blocker to `release` |
| D-07 | The list to try has one item per AC, with no limit on its length, also for an AC that a test proves; an AC that a later AC supersedes gets no item | The user asks for the `uat` of a `done` milestone on purpose, so wants to try all of it; a superseded AC describes a behavior that is gone | A short list of the main path and what the tests see least |
| D-08 | `release` keeps its behavior: a blocker that stops the release still points to a new milestone. Only its reason in `release-and-quick.md` ("no CLI transition back to `building`") is corrected | One concern per quick, and the ACs are at the cap of 6 | `release` also names `/specstral:uat M-###` |
| D-09 | `status` finds a reopened milestone in the git history: it is `defined` or `building`, and a commit of the current branch holds its `spec.md` as `done` | `building` with `uat: no` also stands for a build that stopped before `set done`, and the history already tells the two apart | A new `reopened:` field in `spec.md`: a new stored field that can go stale; a `## UAT log` line: missing until the first fix |
| D-10 | While a reopened milestone is `building`, `specstral set` starts no other milestone, and a reopened `defined` one goes back to `building` only when no other is | D-02 rejects two `building` milestones at once, and only the reopen itself checked it (F-02) | Refuse every second `building` milestone: a build next to a milestone that waits for its first `uat` works today |
| D-11 | A saved bug gets no ` Source:` text, a saved idea for a change gets ` Source: user.`; a blocker to fix stays in `## Blockers` with no row | The rule of `plugin/references/backlog-rows.md`: a later session can check a bug against the code, but not an idea (F-13) | ` Source: user.` on each saved row |

## Not added

- The refusals of `specstral set` for a client repo that is not ready still end with "run specstral set M-### building again" for a `done` milestone: the command works, and `uat-done.md` names `/specstral:uat M-###`.
- A resume of a `defined` reopened milestone that the client repo stops: no text says whether the `- Gate 3: client repo:` line is written. Both readings stop and lose nothing.
- The tamper check misses a merge commit that deletes an AC test file which the merged branch never had (there before Q-043, seen in a probe): an unusual merge, and when no other test names its ACs, the traceability check reports them.
- `plugin/references/close.md` sends the open blockers of a `uat: no` milestone to `release`: `uat-done.md` names `uat` for a reopened one.

## Learnings

- A new way out of a final state reaches each rule that reads that state as final: search `src/` for each reader of the state before the build (F-01, F-20).
- A milestone type that a command never met before (`docs` and `guard` in `uat`) needs each rule of that command read again for the type (F-06, F-07).
- The `uat` load is 1 token under its cap, and the `build` load 3 under the limit of the M-039.AC-01 test: the next rule there needs a cut first.
