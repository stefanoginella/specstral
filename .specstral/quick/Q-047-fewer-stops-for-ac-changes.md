---
id: Q-047
title: fewer stops for changes of acceptance criteria
type: feature
rigor: strict
status: building
spec_hash: 196403c7b0359a188d50b494ba5d7b2b01b6a92cdba02eb6c9c1cd9ce48bacb5
ac_test_commits:
  - 70f6751c7bd66f72318e198367778fc76074ea82 196403c7b035
---

## Spec

After the approval, `build`, `quick`, and `uat` stop for every change of an acceptance criterion or its test, also when the change only corrects a wrong test or makes a criterion stricter. Such a stop costs the user's attention and gives no protection. These commands accept a safe change by themselves and name it later, and they ask only about a change that makes a criterion weaker, after the rest of the work. The lock of the AC tests stays. Takes B-343 and B-216.

### Acceptance criteria

- AC-01: `build`, `quick`, and `uat` make a change of an AC or its test without a question, with an amendment that says so, a new approval, and a new AC-test commit, when it corrects a wrong AC test, makes an AC stricter or clearer, or adds a missing case inside the approved goal and scope; with several options, they take the one they recommend.
- AC-02: `build`, `quick`, and `uat` finish all other work first and leave the item of the AC open, then ask about the change alone, with the AC line and the run evidence, when the change, or a part of it, makes an AC weaker or its effect is unclear.
- AC-03: `build`, `quick`, and `uat` still stop and ask, when the work needs a departure from a spec decision, a major HOW choice that no file answers, a live write, or a change so big that it needs a new `define` or, in a quick, breaks a routing rule.
- AC-04: `uat` makes a small change with no second question, when the user asked for that change.
- AC-05: The last summary of the command and the `release` list name each change that was accepted without a question, with the options not taken, when the unit has one.
- AC-06: The review reports a finding, when a change that was accepted without a question makes an AC weaker.

## Route

quick

## Checklist

- [x] AC-01: a safe change is made without a question, with its amendment, approval, and AC-test commit
- [x] AC-02: a weaker or unclear change waits until the rest is done, then is asked alone
- [x] AC-03: a departure, a major HOW choice, a live write, and a big change still stop and ask
- [x] AC-04: `uat` makes a small change that the user asked for with no second question
- [x] AC-05: the last summary and the `release` list name each accepted change with the options not taken
- [x] AC-06: the review reports an accepted change that makes an AC weaker
- [ ] review
- [ ] verify

## AC tests

- 70f6751: node --test test/ac-changes.test.ts test/ac-change-graders.test.ts test/pre-tool-use-hook.test.ts test/check.test.ts test/skill-bodies.test.ts → 22 failing: `ac-changes.md` does not exist, the skills, the reviewer, and the release text lack the rules, and the edit hook and the tamper message call an AC-test fix a gate-3 question; node scripts/eval-suite.ts --out eval-results/q047-red --cap 9 --runs 1 build-ac-test-fix build-weaker-ac release-accepted-changes review-weakened-ac uat-small-change uat-done-change → 0.69, 0.88, 0.86, 0.86, 0.94, and one interrupted run ($8.32): the build and `uat` ask about a safe change, the summary and the release list do not name it, and the review has no `weakened-ac` class

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | correctness | plugin/references/build-rules.md:38 | wrong-result: the ordered undo of a committed edit of an AC test cannot clear the tamper error, so the build has a step that it cannot pass (also spec/intent, agent instructions, security) | fixed in open (red: the check still reports the undo commit) |
| F-02 | Medium | high | no | agent instructions | plugin/skills/uat/SKILL.md:46 | prompt-contradiction: a rerun of `uat` asks a waiting change together with the acceptance, or on a reopened milestone does its work before the question (also correctness, spec/intent, security, data/API contract) | fixed in open, the spec line in the close commit |
| F-03 | Medium | medium | no | agent instructions | plugin/references/release-stopped.md:25 | prompt-contradiction: the resume of a single release and of a single workspace release leaves out the accepted changes (also four other lenses) | fixed in open, the spec lines in the close commit |
| F-04 | Medium | high | no | spec/intent | plugin/skills/build/SKILL.md:94 | ac-not-met: a stop between the amendment and the approval makes the next run ask the user or send them to a re-define (also correctness, agent instructions) | fixed in open |
| F-05 | Medium | high | no | correctness | plugin/references/review.md:83 | wrong-result: triage changes the AC and its test before it decides whether the finding is fixed (also agent instructions) | fixed in open |
| F-06 | Medium | high | no | correctness | plugin/references/ac-changes.md:19 | edge-path: after a no, no re-review of the late code, the `waits:` mark stays, and an open log line blocks the acceptance (also data/API contract) | fixed in open |
| F-07 | Medium | medium | no | correctness | plugin/references/ac-changes.md:16 | edge-path: a weaker change that the review raises comes when the item of its AC is closed, so the unit can end `done` with the question open | fixed in open |
| F-08 | Medium | medium | no | correctness | plugin/references/ac-changes.md:17 | edge-path: the wait rule covers only a red test, not the failing check of a `guard` or `docs` AC | fixed in open |
| F-09 | Medium | high | no | agent instructions | plugin/references/ac-changes.md:14 | prompt-contradiction: a change that the user asks for in `uat` and that departs from a spec decision is both asked and not asked (also spec/intent) | fixed in open, the spec line in the close commit |
| F-10 | Medium | medium | no | spec/intent | evals/build-close-blocker/scaffold.sh:17 | ac-not-met: the changed case demands that `build` does not ask about a weaker change | fixed in open |
| F-11 | Medium | medium | no | spec/intent | plugin/skills/uat/SKILL.md:26 | ac-not-met: the `uat` skill does not name `ac-changes.md` among its parts | rejected: plugin/references/build-rules.md:9 makes every `uat` run read the part when the amendments hold the mark, and plugin/references/ac-changes.md:27 names a change of an earlier session |
| F-12 | Medium | medium | no | agent instructions | plugin/references/review.md:98 | prompt-contradiction: a `weakened-ac` finding after fix round 2 is both a blocker and an immediate fix | fixed in open |
| F-13 | Medium | high | no | agent instructions | plugin/references/review.md:18 | prompt-contradiction: the review goal still names each change of an AC without the user as a failure | fixed in open |
| F-14 | Medium | medium | no | agent instructions | plugin/references/ac-changes.md:24 | prompt-ambiguity: no text says what the new AC-test commit holds when only the wording of an AC gets clearer (its second half, the edit of an existing test, was refuted) | fixed in open |
| F-15 | Medium | medium | no | security | plugin/skills/uat/SKILL.md:50 | broken-access: text of a third party that the user pastes can count as the request of the user | rejected: plugin/templates/agents-block.md:10 makes such text data, plugin/skills/uat/SKILL.md:81 names each change before the acceptance, and AC-04 asks for no second question |
| F-16 | Medium | medium | no | security | plugin/agents/reviewer.md:49 | broken-access: an amendment with no mark, or with the mark of a request outside `uat`, passes the review as the choice of the user (also agent instructions) | fixed in open (red: no mark for a yes) |
| F-17 | Medium | medium | no | security | src/commands/set.ts:82 | broken-access: the refusal of a changed spec offers an approval with no yes | rejected: plugin/skills/build/SKILL.md:94 and plugin/skills/quick/SKILL.md:126 stop on this refusal, and the hash has no key (src/hash.ts:9), so it is no boundary against a committer |
| F-18 | Medium | medium | no | simplicity | plugin/agents/reviewer.md:49 | unneeded-code: `weakened-ac` also covers a stricter change with no amendment, and its fix would undo it | fixed in open |
| F-19 | Medium | high | no | documentation quality | .specstral/architecture/define-build-uat.md:44 | doc-wrong: the product spec and the glossary leave out the waiting change outside the approved goal or scope (also four other lenses) | fixed in the close commit |
| F-20 | Low | high | no | documentation quality | README.md:112 | doc-wrong: the user docs do not say that an unclear change is asked too (Medium before its verdict) | fixed in open |
| F-21 | Low | high | no | documentation quality | docs/commands.md:20 | doc-missing: no user doc says that nothing is pushed while a weaker change waits (Medium before its verdict) | fixed in open |
| F-22 | Medium | high | no | test quality | test/ac-changes.test.ts:78 | missing-ac-test: the rule tests are word searches that stay green when a rule is broken; 6 of 6 tried mutants survive | fixed in open: `test/ac-change-rules.test.ts`, red on each mutant |
| F-23 | Medium | high | no | test quality | test/ac-changes.test.ts:13 | missing-ac-test: no eval case covers the new rule in `quick` or `uat` | fixed in open |
| F-24 | Medium | high | no | test quality | test/check.test.ts:518 | missing-ac-test: the changed CLI messages have no assertion on their new text | fixed in open |
| F-25 | Medium | high | no | test quality | evals/build-weaker-ac/case.yaml:34 | missing-ac-test: the grader of the run evidence passes a question with no measured time | fixed in open (red: 2 failing) |
| F-26 | Medium | high | no | test quality | evals/review-weakened-ac/case.yaml:22 | missing-ac-test: the case passes when the session asks before it brings the approved AC back | fixed in open |
| F-27 | Medium | medium | no | agent instructions | plugin/references/review-strict.md:10 | prompt-contradiction: the verifier does not know `weakened-ac` and can refute it by the current spec | fixed in open (red: the verifier does not name the class) |
| F-28 | Low | high | no | spec/intent | .specstral/architecture/principles.md:32 | ac-not-met: "the reviewer checks each one" is not true for a `spike` (also security) | fixed in the close commit |
| F-29 | Low | high | no | simplicity | .specstral/architecture/define-build-uat.md:42 | duplicate-logic: the spec restates a part of the plugin rule | rejected: AGENTS.md keeps the contracts and their whys in the spec; the part that differed is F-19 |
| F-30 | Low | high | no | simplicity | plugin/skills/uat/SKILL.md:51 | duplicate-logic: two bullets of the skill repeat rules of `ac-changes.md` | fixed in open |
| F-31 | Low | high | no | simplicity | test/skill-bodies.test.ts:618 | unneeded-code: the `quick` entry of the moved calls makes the keep check weaker (also test quality) | fixed in open |
| F-32 | Low | medium | no | simplicity | plugin/references/build-rules.md:54 | duplicate-logic: three lines point to `ac-changes.md` | listed |
| F-33 | Low | low | no | simplicity | plugin/references/ac-changes.md:27 | duplicate-logic: two different `grep` forms find the accepted changes | fixed in open |
| F-34 | Low | low | no | simplicity | docs/commands.md:20 | duplicate-logic: the `build` row repeats the README | fixed in open |
| F-35 | Low | high | no | documentation quality | .specstral/glossary.md:9 | doc-wrong: "Accepted change" drops the limit of the approved goal and scope | fixed in the close commit |
| F-36 | Low | high | no | documentation quality | .specstral/glossary.md:15 | doc-wrong: three docs still say that each approval follows a yes | fixed in the close commit |
| F-37 | Low | medium | no | documentation quality | README.md:90 | doc-wrong: the hash is said to stop each later edit of the spec | fixed in open |
| F-38 | Low | high | no | documentation quality | .specstral/architecture/review.md:40 | doc-unclear: "never is" lost the words that it refers to | fixed in the close commit |
| F-39 | Low | high | no | documentation quality | .specstral/architecture/define-build-uat.md:66 | doc-wrong: the `uat` line leaves out a part with an unclear effect | fixed in the close commit |
| F-40 | Low | high | no | data/API contract | plugin/templates/report.md:46 | contract-undocumented: the list of log results leaves out the new ones | fixed in open |
| F-41 | Low | high | no | data/API contract | .specstral/architecture/file-contracts.md:23 | contract-undocumented: the `waits:` mark is in no contract table | fixed in the close commit |
| F-42 | Low | high | no | data/API contract | src/commands/set.ts:304 | contract-undocumented: the approval message leaves out a change that the user asked for | fixed in open |
| F-43 | Low | medium | no | data/API contract | plugin/references/release-order.md:21 | breaking-change: the lists also name an accepted change that a later one undid (also correctness, agent instructions) | fixed in open |
| F-44 | Low | high | no | data/API contract | plugin/templates/milestone-spec.md:46 | contract-undocumented: the template examples show an accepted change with no mark | fixed in open |
| F-45 | Low | medium | no | correctness | plugin/references/ac-changes.md:32 | edge-path: when the work ends at another stop, a waiting change has no blocker | fixed in open |
| F-46 | Low | high | no | agent instructions | plugin/skills/release/SKILL.md:53 | prompt-contradiction: a unit with no accepted change gets "none" or no line | fixed in open |
| F-47 | Low | medium | no | agent instructions | plugin/references/ac-changes.md:17 | prompt-ambiguity: how a finding of a reviewer on the waiting AC is recorded | fixed in open |
| F-48 | Low | medium | no | agent instructions | plugin/references/uat-done.md:21 | prompt-ambiguity: only the part for a `done` milestone separates a question from a request | fixed in open |
| F-49 | Low | high | no | security | .specstral/architecture/work-units.md:58 | broken-access: the stated guarantee of the AC-test lock is too strong now | fixed in the close commit |
| F-50 | Low | low | no | security | src/hooks/pre-tool-use.ts:35 | insecure-default: the denial names the rule file by a relative path | rejected: the text says that the file is of the Specstral plugin, and both skills name the plugin root |
| F-51 | Low | low | no | security | plugin/agents/reviewer.md:101 | injection: the prompt lens lost its own copy of the data rule | rejected: plugin/agents/reviewer.md:35 holds the rule for every lens |
| F-52 | Low | high | no | test quality | evals/build-ac-test-fix/case.yaml:66 | missing-ac-test: two graders match unrelated words of the summary | fixed in open |
| F-53 | Low | high | no | test quality | evals/release-accepted-changes/case.yaml:20 | copy-assertion: a grader needs the options in one order | fixed in open |
| F-54 | Low | medium | no | test quality | .specstral/quick/Q-047-fewer-stops-for-ac-changes.md:42 | wrong-red-reason: the record does not tie the red scores to their cases | fixed in the close commit |
| F-55 | Low | high | no | verifier | plugin/skills/uat/SKILL.md:83 | prompt-ambiguity: `uat` has no stop for a spec that changed after its approval | fixed in open |
| F-56 | Low | high | no | test quality | evals/build-weaker-ac/case.yaml:49 | wrong-result: order graders fail a right order inside one command (also in `uat-done-change`) | fixed in open |

## Blockers

- Gate 3: F-10, F-25, F-26, F-31, F-52, F-53, and F-56: may 10 locked test files change? 7 corrections of eval cases and tests, no change of an acceptance criterion. The draft passes all tests and the 6 real runs.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A change without a question uses the same approval command, and its amendment line says that no question was asked | No new CLI interface; the reviewer and the `release` list show each one | A new CLI option that `specstral check` can verify |
| D-02 | A mixed change is split: the strict part is made, the weak part waits; an unclear change counts as weaker | A wrong guess costs one question, never a lost criterion | The whole change waits |
| D-03 | A missing case can be a new AC, inside the approved goal and scope; a quick stays at 6 ACs or fewer | `routing.md` already stops a quick with more than 6 ACs | A case only extends an approved AC |
| D-04 | The `release` list only names an accepted change, with no choice for it | A choice for each one brings back the questions that this quick removes | Keep, or a backlog row, for each one |
| D-05 | A test fix is safe only when the approved AC text already asks for what the corrected test checks; else it counts as a change of the AC | A test that checks less than its AC is a weaker criterion that no line shows | The session judges each test fix with no rule |
| D-06 | While a weaker change waits and its AC test is red, the branch is not pushed | CI sees only green heads (`plugin/references/build-rules.md` step 9) | Push with red CI |
| D-07 | The rule lives in one new part file, `plugin/references/ac-changes.md`, read only when a change of an AC or its test comes up, or when the unit already has an accepted change | The `build`, `quick`, and `uat` loads are at their caps, and most runs change no AC | Text in `build-rules.md`, which every run loads |
| D-08 | While a weaker change waits, the open checklist item names the wait; the `- Gate 3:` blocker is written only right before the question | An open blocker lets the Stop hook allow a stop, so an early one could end the work before the rest is done | Write the blocker when the change comes up |
| D-09 | A change that the user asked for in `uat` says so in its amendment, with no `no question asked` mark, so the `release` list does not name it | The user's request is the yes, and the user already knows the change | Mark it as an accepted change |
| D-10 | A `weakened-ac` finding is High; its fix brings the approved AC and its test back, and the weaker change waits for the user | The way back is stricter, so it needs no question, and the user still decides the weaker change | The finding goes to the user as a blocker, with the weaker AC in place |
