---
id: Q-031
title: uat only for person checks
type: feature
rigor: lean
status: building
spec_hash: 96d73463535c393598c52615982254718815510b2a5da77470f1868efa27dea7
ac_test_commits:
  - dbc5008e4a8279a0fcda91e0e410a274e3a8fc61 96d73463535c
---

## Spec

`uat` should take the user's time only for checks that a person must make (B-221). Today `define` gives a `feature` milestone `uat: yes` when an AC needs a check beyond its AC tests that the session could run itself with the project's tools (a CLI, an MCP, a local environment that `testing.md` names, such as a DDEV site with wp-cli), because `build`'s verify runs no such check for a `feature` AC; `uat` then hands that check to the user as a human action. Seen in another project, where the only person check of two AC lines was whether sample names look real.

### Acceptance criteria

- AC-01: `define` writes `uat: no`, when the only check of a `feature` milestone beyond its AC tests is one that the session can run with a tool that `testing.md` names (a CLI, an MCP, a local environment).
- AC-02: `build`'s verify runs that check and records its command and result in the `verify` item, when a `feature` AC needs a check beyond its AC tests that the session can run with the project's tools.
- AC-03: `uat` lists as a human action only the part of an AC that needs a person (for example whether sample names look real), and shows each part that the session can check with the project's tools as evidence with the result of its run, when an AC mixes both.

## Route

quick

## Checklist

- [x] AC-01: define writes `uat: no` when the only extra check is a session check with a `testing.md` tool (16c6301, eval case `define-uat-session-check`)
- [x] AC-02: build verify runs the session check and records its command and result (4d0c1d2, also in the `checker` agent)
- [x] AC-03: uat asks only the person part of a mixed AC, the rest as evidence with its run result (324f062, eval case `uat-mixed-check`)
- [ ] review
- [ ] verify

## AC tests

- dbc5008: node --test test/uat-person-checks.test.ts → 3 failing: the define `uat` rule names no `testing.md` tools; build-rules step 8 runs no session check for a `feature` AC; uat keeps no person part of a mixed AC and runs no unrecorded session check

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | agent instructions | plugin/agents/checker.md:21 | prompt-ambiguity: the `checker` has no MCP tools, and the line lets it leave an MCP session check out with no `not run` line | fixed in b5b5d6c, 56228f7 |
| F-02 | Medium | medium | no | agent instructions | plugin/references/build-rules.md:21 | prompt-ambiguity: verify judges again which ACs need a session check, so a check that define counted on for `uat: no` may never run | fixed in 56228f7, 1f0704d |
| F-03 | Medium | medium | no | agent instructions | plugin/skills/uat/SKILL.md:46 | prompt-contradiction: the size-cap trim dropped "with no trailer", so a workspace client fix commit gets `Refs: M-###` (also the combined lens, `regression`) | fixed in a16c7d5 |
| F-04 | Medium | low | no | agent instructions | plugin/agents/checker.md:21 | prompt-contradiction: the app-run rule forces a temporary home, so a check through a local environment fails or runs on an empty one (also the combined lens at build-rules.md:21) | fixed in 56228f7, b5b5d6c, a16c7d5 |
| F-05 | Medium | medium | no | correctness | plugin/skills/define/SKILL.md:45 | edge-path: a session check of a `uat: no` milestone that verify records as skipped reaches no person and no blocker | fixed in 56228f7 |
| F-06 | Medium | medium | no | agent instructions | plugin/skills/uat/SKILL.md:37 | prompt-ambiguity: the first message runs a session check before `## Read first` has the session read `build-rules.md` | fixed in a16c7d5 |
| F-07 | Medium | medium | no | documentation quality | docs/workspace-mode.md:16 | doc-missing: the list of steps that run the client's code leaves out the session checks of verify and uat | fixed in 5bcd7ea |
| F-08 | Medium | medium | no | documentation quality | README.md:91 | doc-missing: the build step's list of checks leaves out the session checks | fixed in 5bcd7ea |
| F-09 | Low | medium | no | agent instructions | plugin/skills/uat/SKILL.md:37 | prompt-ambiguity: a session check that is a live write needs its own question, and the first message is one list | fixed in a16c7d5 |
| F-10 | Low | low | no | agent instructions | plugin/references/build-rules.md:84 | prompt-ambiguity: `## Done when` has no item for the session checks of step 8 | fixed in 56228f7 |
| F-11 | Low | low | no | correctness | plugin/skills/uat/SKILL.md:45 | regression: the trim dropped the ban on editing `status:`, `spec_hash:`, `ac_test_commits:` | rejected: build-rules.md:43 still bans editing the `status:`, `spec_hash:`, and `ac_test_commits:` lines, and uat reads it before the first fix |
| F-12 | Low | high | yes | documentation quality | README.md:74 | doc-missing: the uat row still says "what no test can prove", unlike `docs/commands.md` (also the combined lens) | fixed in 5bcd7ea |
| F-13 | Medium | medium | no | test quality | test/uat-person-checks.test.ts:392 | missing-ac-test: no eval case runs a build verify for AC-02 | rejected: quote not found: test/uat-person-checks.test.ts:392 |
| F-14 | Low | low | no | test quality | evals/define-uat-session-check/case.yaml:110 | test-bloat: the define eval may pass on the old rule | rejected: quote not found: evals/define-uat-session-check/case.yaml:110 |
| F-15 | Medium | medium | no | correctness | plugin/references/build-rules.md:21 | wrong-result: the app-run rule cannot apply to a persistent local environment | rejected: quote not found: evals/define-uat-session-check/scaffold.sh:153 (its bug class is F-04) |
| F-16 | Medium | medium | no | agent instructions | plugin/skills/define/SKILL.md:47 | prompt-ambiguity: the size-cap trim made "record it as an `- Existing design:` scope line" a participle, so define may not write the line (fix round 1) | open |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | `build`'s verify finds the session checks by reading each `feature` AC against its AC tests and the tools of `testing.md`; the spec gets no new field or section for them. | A new spec field is a new data format, which would route the quick away or make it `strict`; the AC text and `testing.md` already hold what verify needs | A `- Session checks:` scope line that `define` writes per AC |
| D-02 | No hint in `plugin/templates/testing.md` that a project names its local environment and its CLI there; the rules read the tools that `testing.md` already names. | judgment: the spec does not ask for it, and the template change alone pulls about 15 setup eval cases into the reach | A `## Commands` comment example such as a wp-cli command on a local DDEV site |
