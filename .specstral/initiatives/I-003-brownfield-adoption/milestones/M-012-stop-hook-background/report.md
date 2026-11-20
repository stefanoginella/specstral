---
id: M-012
changelog:
  - "Fixed: the `build` and `quick` Stop hook lets the session end its turn while a background command or monitor runs, not only a spawned agent, so an unattended build waits for a long check instead of polling it."
  - "Changed: the build rules give a background command that can hang a time limit, stop background work the session no longer waits for, and never poll it in the foreground."
---

## Summary

The Stop hook (`src/hooks/stop.ts`, rebuilt bundle) allows the stop, uncounted, while `background_tasks` lists any object entry (D-03); a missing, empty, or malformed list keeps the checklist rule (an array entry too, F-01). `agents.md` and `build-rules.md` wait by ending the turn for an agent, a background command, or a monitor, never poll, give a command that can hang a time limit, and stop leftover work (D-04, F-03 to F-05). Gate 3 (D-05): AC-04 and AC-05 became the manual check, which passed. Review: 16 findings, 9 fixed, F-06 listed as B-058, F-16 rejected. No open blocker. UAT: accepted 2026-11-20.

## Checklist

- [x] T-01: Update `architecture/cli.md` `## Hooks` and `architecture/prompt-rules.md` to the background-work rule (D-03, D-04)
- [x] T-02: Change `src/hooks/stop.ts` to allow the stop, uncounted, while `background_tasks` lists any object entry; rebuild `plugin/bin/specstral`; `npm run check` green
- [x] T-03: Update `plugin/references/agents.md` and `plugin/references/build-rules.md` (wait by ending the turn, no foreground poll, start a background command only to wait for it, stop one you no longer wait for); prompt lint green
- [x] T-04: Run the build, quick, and uat smoke cases under the user's cost cap (D-02), and the manual check (D-01, D-05); record both in `report.md`: the 27 build, quick, and uat smoke cases on 944f043 (`evals/results/m012-smoke`, `--runs 1 --lanes 3`): each at 1.00, $40.85 of the $60 cap; the manual check passed (`## Manual check`, $2.17); run after the review (D-06)
- [x] review (1 round, 6 lenses: spec/intent, correctness, security, simplicity, test quality, agent instructions; 1 fix round, re-review and security re-review clean; skipped: performance: no per-item or I/O loop; UI/a11y: no UI; data/API contract: no stored format, schema, or config key change; documentation quality: no user docs change)
- [x] verify (checker, pass): `npm run check` passes (294 tests, bundle current, plugin and marketplace validate, budget ~895 tok, prompt lint 0); the bundle commits 5fb5528 and eb0400c hold the rebuilt `plugin/bin/specstral`; `specstral check M-012` and `plugin/bin/specstral check M-012` 0 errors; AC-test commit e47bb52 red: 3 failing (AC-01, AC-02); smoke cases and manual check by the session (T-04); visual check skipped: no UI

## AC tests

- e47bb52: node --test test/stop-hook.test.ts → 3 failing: a listed shell task (any non-running-subagent entry) still gets the checklist block, so AC-01 and AC-02 are not met; AC-03 guards today's block and passes
- e47bb52: node --test test/stop-hook.test.ts → the same 3 failing, re-recorded under the D-05 approval (AC-01 to AC-03 and their tests did not change)

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | medium | no | correctness | src/hooks/stop.ts:29 | edge-path: an array entry (`[[]]`) counts as an object entry, so the hook allows a stop that AC-03 blocks (also spec/intent) | fixed in eb0400c (red: 2 failing: `[[]]` and `[[1,2]]` allowed the stop) |
| F-02 | Medium | medium | no | test quality | test/stop-hook.test.ts:201 | missing-ac-test: no AC-03 case with an array entry | fixed in eb0400c: the regression test test/stop-hook-array-entry.repro.test.ts |
| F-03 | Medium | medium | no | spec/intent | plugin/references/build-rules.md:69 | ac-not-met: the never-poll rule names only background commands; `agents.md` has none for agents and monitors (also agent instructions) | fixed in 3d052d8 (verifier confirmed) |
| F-04 | Medium | high | no | agent instructions | plugin/references/build-rules.md:69 | missing-stop: the stop rule names only commands, so a forgotten monitor turns the continuation off (also spec/intent) | fixed in 3d052d8 (verifier confirmed) |
| F-05 | Medium | medium | no | agent instructions | plugin/references/build-rules.md:69 | missing-stop: no time limit, so a hung background command stalls the build with no blocker | fixed in 3d052d8 (verifier confirmed) |
| F-06 | Medium | medium | yes | security | src/hooks/stop.ts:72 | insecure-default: counter write hardening; the diff narrows its reach (verifier) | listed, B-058 |
| F-08 | Low | low | no | simplicity | src/hooks/stop.ts:21 | naming: the field comment says "at least one task", the code counts object entries | fixed in eb0400c |
| F-09 | Low | medium | no | spec/intent | .specstral/architecture/cli.md:70 | plan-drift: "stop it when the wait ends" differs from D-04 | fixed in b1b385e |
| F-10 | Low | medium | no | spec/intent | .specstral/architecture/prompt-rules.md:29 | constitution-break: the new wait rules sit under the agent-queue Why (also agent instructions) | fixed in b1b385e |
| F-11 | Low | medium | no | agent instructions | plugin/references/agents.md:26 | missing-stop: no Done-when item for a leftover background command or monitor | fixed in 3d052d8 |
| F-07 | Low | high | no | spec/intent | report.md:10 | plan-drift: T-04 open while the review runs (verifier lowered it to Low) | listed: T-04 runs after the review fixes, D-06 |
| F-12 | Low | medium | no | simplicity | test/stop-hook.test.ts:153 | duplicate-logic: `blocksWithReason` repeats the `blocks` reason check | listed: AC test file |
| F-13 | Low | medium | no | simplicity | test/stop-hook.test.ts:158 | duplicate-logic: the `COUNTER` path also as a literal at :89 | listed: AC test file |
| F-14 | Low | low | no | simplicity | test/stop-hook.test.ts:168 | unneeded-code: two allow cases add no coverage | listed: AC test file |
| F-15 | Low | medium | yes | agent instructions | plugin/references/agents.md:20 | prompt-contradiction: "end the turn to wait" vs work while agents run | listed (+1 more Low) |
| F-16 | Medium | low | no | correctness | plugin/references/agents.md:22 | edge-path: the `timeout` wrapper hint fails on a macOS with no `timeout` (re-review) | rejected: the verifier found `/usr/bin/timeout` on current macOS, and the line names the test runner's timeout option first |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-06 | T-04 (the smoke run and the manual check) runs after the review and its fix rounds, not before the review | D-02 puts the eval run at the end, and a review fix to `plugin/` would need a second paid run | T-04 before the review, by the checklist order |

## Manual check

- Run (D-01, D-05): a fresh sample project (`evals/_fixture/sample.sh defined`, its lean add-and-list milestone) in a `mktemp -d` folder, with `npm test` slowed to about 3 minutes (`sleep 180 && node --test`) and that time named in its `testing.md`; `claude -p` running `/specstral:build` on it with `--plugin-dir` on this repo's `plugin/` at 944f043 (the built hook), Opus 5.5, stream-json transcript; $2.17, exit 0; the folder removed after.
- Part 1, pass: the session ran both slow checks (the red run of the AC-test commit, the verify run) as background commands with a time limit (`timeout 400 npm test`), worked on in the meantime, and ended its turn while only the verify command ran ("The `npm test` verify run is still going, so I'm waiting for it."; transcript line 297, no Stop block). The task notification (line 301) restarted it, and it read the output once and closed verify. No sleep loop and no repeated read: 32 Bash calls, none with `sleep`, each output read once after its notification.
- Part 2, pass: the last `background_tasks_changed` event lists no task before the final turn end, and no `sleep 180` process was left; the build ended `building` for uat (its next command: uat).

## UAT log

- accepted: 2026-11-20

## Learnings

- This build reproduced B-052 live: the installed 0.2.0 Stop hook blocked the stop while only the smoke-run and manual-check shell tasks ran, until its 3-continuation cap. The fix reaches this repo's own sessions only after the release (`constitution.md`: the tool is the released plugin).
