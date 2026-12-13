---
id: Q-031
title: uat only for person checks
type: feature
rigor: lean
status: defined
spec_hash: 96d73463535c393598c52615982254718815510b2a5da77470f1868efa27dea7
---

## Spec

`uat` should take the user's time only for checks that a person must make (B-221). Today `define` gives a `feature` milestone `uat: yes` when an AC needs a check beyond its AC tests that the session could run itself with the project's tools (a CLI, an MCP, a local environment that `testing.md` names, such as a DDEV site with wp-cli), because `build`'s verify runs no such check for a `feature` AC; `uat` then hands that check to the user as a human action. Seen in another project, where the only person check of two AC lines was whether sample names look real.

### Acceptance criteria

- AC-01: `define` writes `uat: no`, when the only check of a `feature` milestone beyond its AC tests is one that the session can run with a tool that `testing.md` names (a CLI, an MCP, a local environment).
- AC-02: `build`'s verify runs that check and records its command and result in the `verify` item, when a `feature` AC needs a check beyond its AC tests that the session can run with the project's tools.
- AC-03: `uat` lists as a human action only the part of an AC that needs a person (for example whether sample names look real), and shows each part that the session can check with the project's tools as evidence with the result of its run, when an AC mixes both.

## Route

quick

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | `build`'s verify finds the session checks by reading each `feature` AC against its AC tests and the tools of `testing.md`; the spec gets no new field or section for them. | A new spec field is a new data format, which would route the quick away or make it `strict`; the AC text and `testing.md` already hold what verify needs | A `- Session checks:` scope line that `define` writes per AC |
