---
id: M-012
title: stop hook background
type: feature
rigor: strict
uat: yes
status: building
spec_hash: a3c46ee2c51e3d3f84e8cbf0b7789b2d9c15b85c5f8f4d057b0a66d25df2e53f
ac_test_commits:
  - e47bb52e5ab6390ac5d5a443ccf9e9888dd4c7c8 144292c74eeb
  - e47bb52e5ab6390ac5d5a443ccf9e9888dd4c7c8 a3c46ee2c51e
---

## Goal

A Specstral session that waits for background work (a spawned agent, a background command, or a monitor) ends its turn, and the work's end or event restarts it, so the session never polls in the foreground. Today the Stop hook of `build` and `quick` allows the stop only while a spawned agent runs, so a session that waits for a long background command gets its stop blocked and polls instead. Evidence: the M-006 build, where the hook blocked the stop twice during the 60-case eval run, and the session then polled for about 25 minutes. This is for every user who runs an unattended `build` or `quick` with a long check.

## Scope

- Spec first: `architecture/cli.md` `## Hooks` (the agent rule becomes the background-work rule, D-03), `architecture/prompt-rules.md` (the agent-queue line on ending the turn to wait).
- `src/hooks/stop.ts` with its unit tests in `test/stop-hook.test.ts`, and the rebuilt `plugin/bin/specstral`: while the hook input's `background_tasks` lists any task, the hook allows the stop and does not count it (D-03).
- `plugin/references/agents.md` and `plugin/references/build-rules.md`: the session ends its turn to wait for a running agent, background command, or monitor, and never polls one in the foreground. It starts a background command only to wait for it, and stops one that it no longer waits for before it ends the turn (D-04).
- Fact (Claude Code hooks docs, https://code.claude.com/docs/en/hooks.md, fetched 2026-11-20): `background_tasks` lists only in-flight work, each entry with `id`, `type`, `status`, and `description`; types `shell` (a background command), `monitor`, `subagent`, `workflow`, `teammate`, `cloud session`, `MCP task`. Before Claude Code 2.1.329 a monitor is listed as `shell` (CHANGELOG 2.1.329).
- Eval runs and the manual check: D-01, D-02.
- The manual check (D-01, D-05) passes when: the session of a `build` ends its turn while its background command runs, and goes on with the work after the command ends, with no foreground poll (no sleep loop, no repeated read of the command's output or status), when it runs a long check in the background; and no background command or monitor that the session started still runs, when the session ends its last turn of a `build`.

## Out of scope

- The hooks of other hosts: B-046.
- `session_crons` (a scheduled wake-up of the session) in the hook input: no Specstral command schedules one.

## Acceptance criteria

- AC-01: `specstral hook stop` allows the stop (exit code 0, no output), when a `building` unit has open checklist items and no blocker, and the hook input's `background_tasks` lists at least one task, of any type or status (for example `shell` `running`, `monitor` `running`, `subagent` `pending`, `workflow` `running`).
- AC-02: A stop allowed for a listed task leaves the continuation count of the session as it was: the next stops with no listed task and `stop_hook_active` true are blocked until the count reaches 3, then allowed, when the hook had blocked before in the same session.
- AC-03: `specstral hook stop` blocks the stop with today's reason, when a `building` unit has open checklist items and no blocker, and `background_tasks` is missing, an empty list, not a list, or a list with no object entry.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The prompt part (the session ends its turn to wait, with no foreground poll) is proven by the manual check: a real build on a sample project where the session starts a background command; the report records the ended turn and the restart. No new eval case | The user's pick: the failure shows only in a live session with a long command; an eval run would pay for that wait each run, and a no-polling grader on a transcript is fragile | A new smoke eval case; both |
| D-02 | Eval runs at the end of M-012: only the build, quick, and uat smoke cases (27), the commands where the Stop hook acts. The other reached cases run in the full suite before the I-003 release. A waiver of `constitution.md` `## Definition of Done` for this milestone, shown to the user | The user's pick: the change to `agents.md` reaches about 81 of 88 cases, and the risk sits in the commands where the hook acts | The Definition of Done as written (every reached case now, as M-010 D-04) |
| D-03 | The hook allows the stop, uncounted, while `background_tasks` lists any task, whatever its type or status | The user's pick: the hooks docs say the list holds only in-flight work that will wake the session; this works on Claude Code 2.1.327, which lists a monitor as `shell`, and on new task types with no spec change | Only `shell`, `monitor`, and `subagent`, `running` or `pending`; the same 3 types, `running` only |
| D-04 | A process that runs for the whole session (a dev server) also allows the stop, since the hook cannot tell it from a command the session waits for. The build rules add: start a background command only to wait for it, and stop one that you no longer wait for before you end the turn | The user's pick: the input has no field that marks a waited-for task, and Specstral's app-run rule already starts and stops the app in one command (`plugin/references/visual-check.md`), so the rule keeps Specstral sessions from turning the continuation off | Allow with no prompt rule |

## Amendments

- D-05: AC-04 and AC-05 leave the AC list and become the manual check of `## Scope`, with the same pass criteria: `specstral check` needs a test that names each AC, and D-01 proves them by a manual check with no test. The build gate 3 of 2026-11-20; the user's pick over an eval case tag or a test comment.
