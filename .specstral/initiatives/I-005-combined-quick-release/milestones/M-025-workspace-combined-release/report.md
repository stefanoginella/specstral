---
id: M-025
---

## Checklist

- [x] T-01: Update the contracts: the new `architecture/workspace-combined-release.md`, the pointer lines in `combined-release.md` and `workspace-release.md` and the link in `architecture.md` `## Product contracts`, the verb's set form in `cli.md` and `workspace-release.md` `## Verb`, `merge-tree` and `commit-tree` in the client write list of `workspace-flow.md`, and the `testing.md` risk rows: 62b04cb (the set form in the new file, D-10)
- [x] T-02: The verb `specstral workspace release` with a set: the per-ID refusals, the quicks read on their branches, the set facts and `quick:` lines; rebuild the bundle (AC-01): e2d21ea (`npm run check` exit 0, 790 tests)
- [x] T-03: The plugin text: `plugin/references/release-combined-workspace.md`, the read rule in the release skill and in `release-combined.md` (its workspace refusal removed), the fixed-form copy for the trial merge where the lint keeps it equal; the eval hub and reach map rows of the new cases (AC-02 to AC-08): 361704d (the read rule in `release-combined.md`, the skill body at its cap unchanged; the trial-merge fixed form written out in the new reference, no lint copy; the hub rows in `evals/reach-hubs.json`; the reach-map rows come from the first recorded runs; `README.md`)
- [ ] review
- [ ] verify

## AC tests

- 026b6e4: npm test → 7 failing of 790: each M-025.AC-01 set-form test, the verb refuses the second ID as an unexpected argument (exit 2); the 7 `release-combined-workspace` eval cases (AC-02 to AC-08) on the new `evals/_fixture/workspace-combined-release` fixture: each case.yaml loads, each scaffold ran once, 240 graders matched against the scaffold states (every release-result grader fails) and simulated correct and bad runs; `release-combined-refuse` and `-no-id` re-tagged to M-025.AC-02 (supersedes M-024.AC-02)
- 4537906: node --test test/workspace-release.test.ts test/eval-tools-combined.test.ts test/eval-gh-merge.test.ts → green: the AC-test fix of D-13 (gate 3 of 2026-12-02): the CLI tests of F-13 to F-16 and F-57 cover behavior the code already has (each fails on its finding's mutant), and the eval changes are graders and fixture tools (each new grader passes a simulated correct run and fails its finding's bad input); the 2 new eval git tool tests fail on the old tool; npm test 796 pass

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-09 | The eval runs of M-025 stay under a $40 cap | The user's pick (2026-12-02), as M-024 D-09: the new cases at 3 runs each, the core and reached smoke cases once, and one rerun round after the review fixes | $25 (no room for reruns); $60 |
| D-10 | The set form of the verb lives in `workspace-combined-release.md` `## Verb`, with a pointer line in `workspace-release.md` `## Verb` | `workspace-release.md` holds 13,751 chars of a 12,000 soft cap; the new file keeps the whole workspace combined release in one place | The set form in `workspace-release.md` `## Verb` (the plan's T-01 wording: further over its cap) |
| D-11 | The client changelog section holds the entries of the client set only (the quicks with client commits); the client version keeps the verb's bump from all the quicks (AC-01) | D-04: only the quicks with client commits go to the client release, so a root-only entry does not reach the client's users | The entries of all the quicks, as in the root section |
| D-12 | The verb reads each quick in the working tree when it holds it, else on its `q-###-` branch through git; its state rule takes `done` or `released`, as the one-ID form | A resume after the root merge finds the quicks `released` on the default branch, where no unmerged quick branch is left | Only unmerged `q-###-` branches (a resume after the root merge would refuse the set) |
| D-15 | `release/*` joins `main`, `master`, `feat/*`, and `fix/*` as the client branch names that the guess of the client default branch accepts (`workspace-flow.md` `## Client branches`), so a client release branch never makes the default branch unknown (F-01) | The user's pick at the gate 3 of 2026-12-02 (answer 3A): one contract line and one code line; a stopped release resumes, and later units start | Delete the client release branch after its merge (a stop before the merge still leaves the release unresumable) |
| D-16 | The client CI wait stops, before any read, when a client workflow path holds a character other than a letter, a digit, `.`, `_`, `/`, or `-`, and names the file (F-02) | The user's pick at the gate 3 of 2026-12-02 (answer 4A): the client name rule of `workspace-flow.md` `## Git in the client repo`; a file name with `$(…)` runs in a shell, quoted or not | A CLI verb that lists the client workflows (more scope) |
