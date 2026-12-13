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

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | `build`'s verify finds the session checks by reading each `feature` AC against its AC tests and the tools of `testing.md`; the spec gets no new field or section for them. | A new spec field is a new data format, which would route the quick away or make it `strict`; the AC text and `testing.md` already hold what verify needs | A `- Session checks:` scope line that `define` writes per AC |
| D-02 | No hint in `plugin/templates/testing.md` that a project names its local environment and its CLI there; the rules read the tools that `testing.md` already names. | judgment: the spec does not ask for it, and the template change alone pulls about 15 setup eval cases into the reach | A `## Commands` comment example such as a wp-cli command on a local DDEV site |
