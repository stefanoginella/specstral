---
id: Q-004
title: uat asks only for the checks that need a person
type: feature
rigor: lean
status: defined
spec_hash: 87316887feced7337e9685ac791a9186c4a2666bf36b05a22435984ce5ac5e6e
---

## Spec

`/specstral:uat` gives the user one human action per AC, also for the ACs that a unit test, an eval case, or the session's own run already proves: 7 uat sessions gave 44 manual actions, and about 30 of them repeated such a check; the user asked three times why they run what the evals ran ([R-006](../research/R-006-feedback-triage-2026-11.md) `### uat: manual actions`). Too many actions make the user give up on the process. uat keeps as human actions only what no automated check can see (a subjective look, the design, how a question reads on screen, a live service, credentials), names the other ACs as evidence, and says so when nothing needs a person. `define` uses the same test for `uat` itself: internal milestones (M-011, M-012) reached uat only because they changed CLI output. `done` still comes only after the user's yes.

### Acceptance criteria

- AC-01: The first uat message lists as human actions only the checks that no test, eval case, or session run proves, each with the reason it needs a person, and names each other AC once with the check that proves it, when uat starts.
- AC-02: The first uat message says that nothing needs a person and asks one question for the open blockers and the acceptance, when no check needs a person.
- AC-03: Define writes `uat: no` for a `feature` milestone whose ACs need no person, also when it changes CLI output, and `uat: yes` when an AC needs one.

## Route

quick

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The `define` rule for `uat` changes in this quick, with draft AC-01 and AC-02 merged to stay at 3 ACs | The user's answer: one concern, one changelog entry (fewer manual checks at acceptance) | A backlog row; route both to `/specstral:plan` |
| D-02 | `define` writes `uat: yes` for a `feature` milestone only when an AC needs a person (a subjective look or design, how text reads on screen, a live interactive session, a live service, credentials); gate 1 still shows the value | The user's answer; the same test as the uat filter, and M-011 and M-012 had no such AC | `yes` by surface (UI and interactive flows); keep the rule |
| D-03 | This repo's manual check (`.specstral/testing.md` `## Rules`) is the build session's work (`claude -p` on a temp sample project); only a part that needs a live interactive session becomes a uat item, with its reason | The user's answer; M-012 `report.md` `## Manual check` shows a build session can run it | A backlog row |
