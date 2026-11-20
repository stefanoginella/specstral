---
id: M-012
---

## Checklist

- [ ] T-01: Update `architecture/cli.md` `## Hooks` and `architecture/prompt-rules.md` to the background-work rule (D-03, D-04)
- [ ] T-02: Change `src/hooks/stop.ts` to allow the stop, uncounted, while `background_tasks` lists any object entry; rebuild `plugin/bin/specstral`; `npm run check` green
- [ ] T-03: Update `plugin/references/agents.md` and `plugin/references/build-rules.md` (wait by ending the turn, no foreground poll, start a background command only to wait for it, stop one you no longer wait for); prompt lint green
- [ ] T-04: Run the build, quick, and uat smoke cases under the user's cost cap (D-02), and the manual check (D-01, D-05); record both in `report.md`
- [ ] review
- [ ] verify

## AC tests

- e47bb52: node --test test/stop-hook.test.ts → 3 failing: a listed shell task (any non-running-subagent entry) still gets the checklist block, so AC-01 and AC-02 are not met; AC-03 guards today's block and passes
- e47bb52 (re-recorded under the D-05 approval, no new AC-test commit: AC-01 to AC-03 and their tests did not change): node --test test/stop-hook.test.ts → the same 3 failing
