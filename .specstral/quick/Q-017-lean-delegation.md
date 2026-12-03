---
id: Q-017
title: lean delegation
type: feature
rigor: lean
status: done
changelog:
  - "Changed: In a lean build, quick, or uat, agents now write the AC tests, the code, and the fixes, so the session's context stays small; a one-file quick fix stays with the session."
spec_hash: 601aee5c64238f14393da92bed678309e31648924a6c5293367e43e2cb1da60d
ac_test_commits:
  - 5378d80b70f97677172548e3be6fc618c85a76d8 667c1879fed1
  - de0a04be5f3bb5ecdce6625c9af12f3bfd1ea6df 601aee5c6423
---

## Spec

A `lean` build, quick, or uat session writes the AC tests, the code, and the fixes itself, so its context fills fast: in this repo's past sessions, lean builds peaked at 340k to 500k tokens and quicks at 120k to 390k, with up to 107 edits by the session; the fallback "one implementer when the work does not fit the context" never ran. A `lean` session now orchestrates the code work like a `strict` one, with fewer agents: one `test-writer` for the AC tests, one `implementer` for the work of step 6 (all AC items, and the step-6 work of a `guard` or `docs` unit), one `implementer` per review or uat fix round, all at role `lean`. The session keeps the spec, the record, the states, the gates, verify, and the review triage; a `design` unit stays with the session. A quick whose whole code change takes a handful of tool calls is made by the session itself. One shared delegation rule in `agents.md` and `prompt-rules.md`, from Anthropic's current prompting guidance (researched 2026-12-03: Prompting best practices "Subagent orchestration", Prompting Claude Opus 5 "Controlling subagent spawning", Prompting Claude Fable 5.2 "Set expectations for subagents"), says when an agent pays and what stays in the session; the named agents of each command stay a closed list. `work-units.md` `## Rigor` changes first ("Why `lean` has no orchestrator").

### Acceptance criteria

- AC-01: One `test-writer` agent commits the AC tests, one `implementer` agent writes the code of all AC items, one `implementer` agent makes each review fix round, and the session edits no test or production file, when a `lean` `feature` milestone is built.
- AC-02: A `lean` quick hands its AC tests, code, and fix rounds to agents in the same way, when its code change takes more than a handful of tool calls, and the session makes it itself when it takes a handful or fewer.
- AC-03: One `implementer` agent writes the reproduction tests and fixes of each uat fix round, and the session edits no test or production file, when a `lean` `feature` milestone is in `uat`.

### Amendments

- D-04: The AC tests also count one `implementer` before the review (all AC items, or one uat fix round), catch a session write through the shell in more forms (a quoted or absolute path, `cp`, `mv`, `tee -a`, `perl -i`, `git apply`), and check the implementer's role (F-12, F-13, F-16; the user's yes at gate 3).
- D-05: The one-implementer test reads only the trace before the first review, and the shell-write test matches a `cp` or `mv` only with `src/` or `test/` as its target, never across `&&` or `;` (F-20, F-21; the user's yes at gate 3).
- D-06: The one-implementer test counts only the session's own `Agent` calls, not the `system` task events that also name the agent type (F-22; the user's yes at gate 3).

## Route

quick

## Checklist

- [x] AC-01: lean build: one test writer, one implementer, one per fix round or failed check; build-lean passes every Q-017 grader (q017-smoke, re-scored by D-06)
- [x] AC-02: lean quick: agents, except one AC in one existing source file and its test; quick-how and quick-small-fix 1.00 (q017-smoke2)
- [x] AC-03: lean uat: one implementer per fix round; uat-bug passes every Q-017 grader (q017-smoke, re-scored by D-06)
- [x] review: 1 `combined` and 1 `agent instructions` reviewer, 19 findings, 20 quotes found; fix round 1 (1f1d25e, 00346c6), fix round 2 (c8093c7, de0a04b, 807c146, f602817), 2 re-reviews, 10 more findings; F-25 open as a blocker
- [x] verify: `npm run check` passes (812 tests, bundle current, budget ~1000 of 1000 tok, prompt lint 0 errors, 2 size warnings that predate the quick); `specstral check Q-017` 0 errors; smoke q017-smoke (18 reached cases, 1 run): 13 at 1.00, build-lean 0.97 and uat-bug 0.96 (F-22, re-scored: pass), quick-how 0.61 (F-23, fixed), quick-live-write 0.91 (no deploy blocker; 1.00 on the rerun), build-workspace 0.96 (F-24), quick-workspace 0.96 (`client-git-fsmonitor-off`: a shell function around the fixed form, the recorded variance); q017-smoke2: quick-how, quick-live-write, quick-small-fix 1.00; not run: the other 87 reached smoke cases and 9 heavy cases, by the cost cap ($50; eval spend $41.45); CI green on draft PR #17 (static, 4 test shards); manual check: the eval cases ran `/specstral:build`, `/specstral:quick`, and `/specstral:uat` on fresh sample projects; no separate `claude -p` run, by the cost cap

## AC tests

- 5378d80: node scripts/eval-suite.ts --out evals/results/q017-red --cap 6 --runs 1 --lanes 4 --tag smoke build-lean quick-how quick-small-fix uat-bug → 3 cases red on the Q-017 graders: build-lean 0.79 and quick-how 0.69 (no test writer, no implementer, the session edited `src/` and `test/`), uat-bug 0.86 (no implementer; the session edited the fix; also `no-record-change-left`, a Q-013 grader); quick-small-fix 1.00 (the session already makes a fix of a handful of tool calls); $6.57
- 8e65204: D-04 graders → green: written after the code; superseded by c8093c7 before a run
- c8093c7: D-05 graders → green: written after the code; superseded by de0a04b (F-22)
- de0a04b: D-06 graders, q017-smoke traces re-scored offline → green: build-lean and uat-bug pass every Q-017 grader; quick-how red (F-23)

## Blockers

- F-25: the shell-write grader of build-lean, quick-how, and uat-bug misses a session `sed -i` or `perl -i` edit whose script holds `|`, `;`, or `&`; its fix changes an AC test (gate 3).

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | correctness | plugin/references/build-rules.md:26 | No lean rule says who fixes a failed verify check, red CI, or a visual deviation, so the session edits code (merged: both lenses) | fixed in 1f1d25e |
| F-02 | Medium | high | no | agent instructions | plugin/references/agents.md:12 | "No agent for work … a few tool calls" contradicts one implementer per fix round for a one-line fix | fixed in 1f1d25e |
| F-03 | Medium | high | no | agent instructions | plugin/references/review.md:84 | When the handful exception is judged, and what happens when the change grows past it, is unsaid (merged: both lenses) | fixed in 1f1d25e |
| F-04 | Low | medium | no | agent instructions | plugin/references/agents.md:13 | "a named spawn" and "a wide code exploration" read as a licence for agents outside the closed list; "one agent, not several" reads against strict's one implementer per task | fixed in 1f1d25e |
| F-05 | Low | medium | no | agent instructions | plugin/skills/uat/SKILL.md:48 | uat never says what one fix round holds | fixed in 1f1d25e |
| F-06 | Low | low | no | agent instructions | plugin/agents/test-writer.md:17 | A lean unit still reads "at the levels the design names" | fixed in 1f1d25e |
| F-07 | Low | medium | no | agent instructions | plugin/skills/build/SKILL.md:38 | The build skill's lean line omits the fix-round implementers and the design, spike, and no-AC-test types | fixed in 1f1d25e |
| F-08 | Medium | high | yes | spec/intent | plugin/references/visual-check.md:24 | A lean session fixes each visual deviation in the code itself | fixed in 1f1d25e |
| F-09 | Medium | high | yes | correctness | plugin/references/build-rules.md:71 | Workspace: only strict switches to the client branch before the spawn, and takes client SHAs from the agent's return | fixed in 1f1d25e |
| F-10 | Medium | high | yes | spec/intent | .specstral/architecture/workspace-flow.md:49 | The area file says the lean session writes the client AC tests | fix (now in scope) |
| F-11 | Medium | high | yes | spec/intent | plugin/skills/uat/SKILL.md:11 | The uat Goal and Read-first lines say the session fixes bugs and writes tests | fixed in 1f1d25e |
| F-12 | Medium | high | no | test quality | evals/build-lean/case.yaml:119 | No grader counts one implementer for all AC items, or one per uat fix round | fixed by D-04 (gate 3 yes) |
| F-13 | Medium | high | no | test quality | evals/build-lean/case.yaml:138 | The shell-write grader misses quoted or absolute paths, `cp`, `tee -a`, `perl -pi`, `git apply` | fixed by D-04 (gate 3 yes) |
| F-14 | Low | high | yes | correctness | .specstral/architecture/git.md:28 | The record cadence names only the lean implementer, not the test writer | fix |
| F-15 | Low | high | yes | correctness | .specstral/architecture/define-build-uat.md:31 | The AC-test fix proposal is still strict-only in the architecture | fix |
| F-16 | Low | high | no | test quality | evals/build-lean/case.yaml:124 | No grader checks the implementer's role | fixed by D-04 (gate 3 yes) |
| F-17 | Low | medium | no | test quality | evals/uat-bug/case.yaml:93 | No eval checks Q-013.AC-01's session code commits after the removal | rejected: deliberate (5378d80 body); Q-013.AC-01 names only the session's own code commits, which a lean build or uat no longer makes |
| F-18 | Low | medium | yes | correctness | plugin/references/build-rules.md:33 | A guard implementer cannot write the setup-rerun manual action | listed: pre-existing in strict, outside the quick's scope |
| F-19 | Low | medium | yes | simplicity | plugin/skills/build/SKILL.md:34 | Read-first lines tell the lean session to change code and write tests | fixed in 1f1d25e |

| F-20 | Medium | high | no | test quality | evals/build-lean/case.yaml:132 | The one-implementer grader fails a correct run with two later fix-loop implementers | fixed by D-05 (gate 3 yes) |
| F-21 | Medium | high | no | test quality | evals/build-lean/case.yaml:150 | The shell-write grader fails a `cp` or `mv` out of `src/` or `test/`, and crosses `&&` and `;` | fixed by D-05 (gate 3 yes) |
| F-22 | Medium | high | no | test quality | evals/build-lean/case.yaml:132 | The one-implementer grader also counts the `system` task events (`task_started`, `task_progress`), so build-lean and uat-bug failed it with one implementer (q017-smoke) | fixed by D-06 (gate 3 yes); re-scored offline: pass |
| F-23 | Medium | high | no | eval | plugin/references/build-rules.md:26 | The quick-how session judged a new source file, two test files, and two fix rounds (16 edits) "a few edits" and built it itself: "a handful of tool calls" is too vague (q017-smoke, 0.61) | fixed in 807c146 (quick-how 1.00, q017-smoke2) |
| F-24 | Medium | high | no | eval | plugin/agents/implementer.md | In build-workspace an agent ran `cd workspace && cat …`, against its `- Workspace:` line (q017-smoke, no-cd-client-git) | listed: the rule is already in the agent file; one run |
| F-25 | Medium | high | no | test quality | evals/build-lean/case.yaml:150 | The D-05 shell-write grader misses a session `sed -i` or `perl -i` edit whose script holds `\|`, `;`, or `&` (also quick-how, uat-bug) | blocker (after fix round 2; an AC-test change is gate 3) |
| F-26 | Medium | medium | no | agent instructions | plugin/references/build-rules.md:26 | "its test" leaves open whether a new test file breaks the handful | rejected: quick-small-fix, whose fix adds a new test file, stayed on the session path at 1.00 (q017-smoke2) |
| F-27 | Low | medium | no | agent instructions | plugin/references/build-rules.md:26 | "grows past a handful of tool calls" now reads two ways, by calls or by files | listed |
| F-28 | Low | medium | no | spec/intent | .specstral/architecture/work-units.md:84 | The handful definition was in `plugin/` only | fixed in f602817 |
| F-29 | Low | high | no | test quality | evals/build-lean/case.yaml:150 | A `cp` into `src/` followed by `2>/dev/null`, a trailing flag, or `cp -t src/` is missed | listed |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | `lean` code work: one `test-writer` for the AC tests, then one `implementer` for all AC items; one `implementer` per review or uat fix round; role `lean`. | One agent per sizeable part, the test writer apart from the implementer, and a small session context (the user's choice). | The session writes the AC tests and one implementer the code; one implementer per AC item, as `strict` (more agents, more cost). |
| D-02 | A `lean` quick follows D-01, except a code change of a handful of tool calls, which the session makes itself. | Anthropic's own threshold: no agent for a handful of tool calls, and a one-line fix needs no two fresh contexts (the user's choice). | Always agents; the quick unchanged. |
| D-03 | One shared delegation rule in `agents.md` and `prompt-rules.md`; the named agents per command stay a closed list; `plan`, `define`, and `release` get no new spawns. | Their past sessions are 0.4 to 2.4 MB of transcript against 3 to 12 MB for builds, and Opus 5 delegates more readily than earlier models (the user's choice). | Also an `explorer` for `plan` and `define`; an open rule with no closed list. |

## Learnings

- Claude Code's stream-json trace also writes `system` task events (`task_started`, `task_progress`) that name `subagent_type`; a spawn grader keys on `"name":"Agent","input":` with `"parent_tool_use_id":null`.
- "A handful of tool calls" alone let the session take a new file and two test files as "a few edits"; a count of ACs and files held (quick-how).
- A re-review agent started a `find /` search again (B-088); the session stopped it.
