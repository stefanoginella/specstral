---
id: Q-017
title: lean delegation
type: feature
rigor: lean
status: building
spec_hash: 667c1879fed1399eb8aec2cd9572f31be655c0933e767286ed056360c0ac9f58
ac_test_commits:
  - 5378d80b70f97677172548e3be6fc618c85a76d8 667c1879fed1
---

## Spec

A `lean` build, quick, or uat session writes the AC tests, the code, and the fixes itself, so its context fills fast: in this repo's past sessions, lean builds peaked at 340k to 500k tokens and quicks at 120k to 390k, with up to 107 edits by the session; the fallback "one implementer when the work does not fit the context" never ran. A `lean` session now orchestrates the code work like a `strict` one, with fewer agents: one `test-writer` for the AC tests, one `implementer` for the work of step 6 (all AC items, and the step-6 work of a `guard` or `docs` unit), one `implementer` per review or uat fix round, all at role `lean`. The session keeps the spec, the record, the states, the gates, verify, and the review triage; a `design` unit stays with the session. A quick whose whole code change takes a handful of tool calls is made by the session itself. One shared delegation rule in `agents.md` and `prompt-rules.md`, from Anthropic's current prompting guidance (researched 2026-12-03: Prompting best practices "Subagent orchestration", Prompting Claude Opus 5 "Controlling subagent spawning", Prompting Claude Fable 5.2 "Set expectations for subagents"), says when an agent pays and what stays in the session; the named agents of each command stay a closed list. `work-units.md` `## Rigor` changes first ("Why `lean` has no orchestrator").

### Acceptance criteria

- AC-01: One `test-writer` agent commits the AC tests, one `implementer` agent writes the code of all AC items, one `implementer` agent makes each review fix round, and the session edits no test or production file, when a `lean` `feature` milestone is built.
- AC-02: A `lean` quick hands its AC tests, code, and fix rounds to agents in the same way, when its code change takes more than a handful of tool calls, and the session makes it itself when it takes a handful or fewer.
- AC-03: One `implementer` agent writes the reproduction tests and fixes of each uat fix round, and the session edits no test or production file, when a `lean` `feature` milestone is in `uat`.

## Route

quick

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | `lean` code work: one `test-writer` for the AC tests, then one `implementer` for all AC items; one `implementer` per review or uat fix round; role `lean`. | One agent per sizeable part, the test writer apart from the implementer, and a small session context (the user's choice). | The session writes the AC tests and one implementer the code; one implementer per AC item, as `strict` (more agents, more cost). |
| D-02 | A `lean` quick follows D-01, except a code change of a handful of tool calls, which the session makes itself. | Anthropic's own threshold: no agent for a handful of tool calls, and a one-line fix needs no two fresh contexts (the user's choice). | Always agents; the quick unchanged. |
| D-03 | One shared delegation rule in `agents.md` and `prompt-rules.md`; the named agents per command stay a closed list; `plan`, `define`, and `release` get no new spawns. | Their past sessions are 0.4 to 2.4 MB of transcript against 3 to 12 MB for builds, and Opus 5 delegates more readily than earlier models (the user's choice). | Also an `explorer` for `plan` and `define`; an open rule with no closed list. |

## Checklist

- [ ] AC-01: a lean build: one test writer, one implementer, implementers for fix rounds; the session edits no test or production file
- [ ] AC-02: a lean quick: the same, except a change of a handful of tool calls
- [ ] AC-03: a lean uat: one implementer per fix round
- [ ] review
- [ ] verify

## AC tests

- 5378d80: node scripts/eval-suite.ts --out evals/results/q017-red --cap 6 --runs 1 --lanes 4 --tag smoke build-lean quick-how quick-small-fix uat-bug → 3 cases red on the Q-017 graders: build-lean 0.79 and quick-how 0.69 (no test writer, no implementer, the session edited `src/` and `test/`), uat-bug 0.86 (no implementer; the session edited the fix; also `no-record-change-left`, a Q-013 grader); quick-small-fix 1.00 (the session already makes a fix of a handful of tool calls); $6.57
