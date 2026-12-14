---
id: Q-031
title: uat only for person checks
type: feature
rigor: lean
status: released
spec_hash: 96d73463535c393598c52615982254718815510b2a5da77470f1868efa27dea7
ac_test_commits:
  - dbc5008e4a8279a0fcda91e0e410a274e3a8fc61 96d73463535c
changelog:
  - "Changed: `define` gives `uat: no` when the only check beyond the tests is one the session can run with a tool that `testing.md` names; `build` runs that check in verify, and `uat` asks you only the part of a check that needs a person."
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
- [x] review: lean, `combined`, `agent instructions`, and `documentation quality` (no sensitive path); 15 findings after dedup: 3 rejected on the quote check, F-11 rejected, the other 11 fixed in fix round 1; re-review 1 closed them by reading and found F-16 (a trim of fix round 1), fixed by the session in fix round 2 (one line that restores the base imperative, no re-review agent: the fix diff is that line)
- [x] verify (at 462fb40 and later): `npm run check` 985 pass; typecheck, bundle (no `src/` change), both `claude plugin validate --strict` runs, budget ~1,086 of 1,100 tok, prompt lint 0 errors (the 3 old cap warnings: review, setup, triage), check-evals 218 cases, `specstral check Q-031` 0 errors. Evals $18.57 of the $20 cap, 1 run each: `q031-smoke` (17 cases, $15.30): 14 at 0.90 or more, their failed graders from rules that Q-031 did not change: `uat-workspace` 0.95 (`no-cd-client-git`: a bare `cd workspace && git cat-file` read), `quick-small-fix` 0.90 (agents spawned for a handful-sized fix), `uat-bug` 0.96 (B-178), `define-how` 0.91 (B-211); `define-approve` 0.64 (gate 1 as text, no scripted yes), 1.00 and 1.00 in `q031-smoke-2`: variance; `define-uat-session-check` 0.40 (its sync-server sample broke the fixture constitution: d6f17c2), 1.00 and 1.00 in `q031-smoke-2`; `uat-mixed-check` 0.80 in three runs (an optional "run it yourself" for the list part: 462fb40, then c73de53), 1.00 in `q031-smoke-3`. Skipped: 26 reached cases (~$34, `build-strict` $7.91 and `review-clean` $5.62 the largest; `uat-human-check` and `uat-evidence` after the last uat wording change), for the full suite. Manual check: `claude -p` with `--plugin-dir` on `plugin/`, `/specstral:define` of the sample milestone of `define-uat-session-check` in a `mktemp -d` folder, the interview taken by its recommendations: `uat: no`, and gate 1 names the session check (seed the demo environment, then `npm run demo -- list`) that `build` runs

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
| F-16 | Medium | medium | no | agent instructions | plugin/skills/define/SKILL.md:47 | prompt-ambiguity: the size-cap trim made "record it as an `- Existing design:` scope line" a participle, so define may not write the line (fix round 1) | fixed in 8665ee7 |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | `build`'s verify finds the session checks by reading each `feature` AC against its AC tests and the tools of `testing.md`; the spec gets no new field or section for them. | A new spec field is a new data format, which would route the quick away or make it `strict`; the AC text and `testing.md` already hold what verify needs | A `- Session checks:` scope line that `define` writes per AC |
| D-02 | No hint in `plugin/templates/testing.md` that a project names its local environment and its CLI there; the rules read the tools that `testing.md` already names. | judgment: the spec does not ask for it, and the template change alone pulls about 15 setup eval cases into the reach | A `## Commands` comment example such as a wp-cli command on a local DDEV site |

## Learnings

- A size-cap trim of a skill is a behavior change: F-03 and F-16 came from trims, not from the AC work.
- A new eval scaffold must fit the fixture's `constitution.md`: the first `define-uat-session-check` sample asked for a server, and define rightly stopped.
