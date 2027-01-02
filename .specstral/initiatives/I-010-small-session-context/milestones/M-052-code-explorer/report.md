---
id: M-052
---

## Checklist

- [ ] AC-01: one `explorer` starts and saves its code map before the first brief, only in the units that get one
- [ ] AC-02: `result add … explorer` saves the code map and prints its two numbers
- [ ] AC-03: `result add … explorer` refuses a wrong form and a path that does not exist, and names each problem
- [ ] AC-04: `result list` prints the files, the docs, the unknowns, and each open major choice in full
- [ ] AC-05: the session asks all open major choices of the map together, before the AC tests, and none that a file answers
- [ ] AC-06: the briefs of the test writer and the implementers name the code map, and no brief of the review or the checker does
- [ ] AC-07: with a code map, the session opens no code and no project file before the code is committed
- [ ] AC-08: the session opens `test-quality.md`, `close.md`, and the agent files only where it needs them
- [ ] AC-09: `uat` opens no production code, and its first message comes without the rules of a fix
- [ ] AC-10: after two explorers with no result, the session explores the code itself and the summary says so
- [ ] AC-11: a rerun uses the saved code map, and a new define gets a new explorer
- [ ] AC-12: in workspace mode, the explorer reads the client repo safely and changes nothing there
- [ ] review
- [ ] verify

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-08 | All paid Claude runs of this build have a limit of $100: the new and changed cases before the review and again after its fixes, the core cases once, and one manual check. The other reached cases run before the release | The choice of the user | $60, each case once; $150, more of the reached cases now |
| D-09 | A rerun sees a new define by its commit: a `docs: define` commit of the spec after the commit of the map | It also holds when a session stopped between the new define and the save of the new map. The approval hash also changes with an amendment of the build, which needs no new map | The state `defined` at the start: it misses that stop; the hash of the spec in `state.json` |
