---
id: M-050
---

## Checklist

- [x] T-01: change the product spec in `.specstral/architecture/`, with the new area file `worker-results.md`
- [x] T-02: add the reader of the three forms, which names each problem with its field or line
- [x] T-03: add `specstral result add` for the three agents: the commit check, the stored form, the files, and the redaction
- [x] T-04: add the status lines to `specstral result list`
- [x] T-05: add the rule `failed-check` to `set done` and `check`
- [x] T-06: change the three agent files and `result-add.md`, with the text cuts, the new check lines of the implementer, and the two missing reasons
- [x] T-07: write `plugin/references/worker-results.md`, change `build-rules.md`, `agents.md`, `ac-changes.md`, `review-resume.md`, and the `build`, `quick`, and `uat` skills where they name a return, and set the size limits
- [x] T-08: update the risk row in `testing.md`, the glossary, the hub map of the eval cases, and the user docs that name the old way
- [ ] T-09: run the new, the reached, and the core eval cases under the user's cost cap, and the manual check of a `strict` build on a sample project
- [ ] review
- [ ] verify

## AC tests

- ea124b4: node --test test/result-worker-*.test.ts test/worker-result-graders.test.ts test/audit-agents.test.ts → 66 failing of 115: "implementer", "test-writer", and "checker" are no agents of `result add` (64), and `implementer.md` has the old `checks:` line and no reason for the naming rule (2); the others guard texts that stay or try the graders on invented traces, and the eval cases run in T-09

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-09 | The eval runs of this build have a limit of $130: about 18 cases of this change before the review and again after its fixes, the core cases once, and the manual check. The other reached cases run before the release | The change reaches 172 cases with a recorded cost of $202 for one run (the choice of the user) | $75, each case only after the review; $260, every reached case once |

## Prompt cuts

What left the prompts, and where each rule stands now.

T-06 (a98a98b):

- `implementer.md`: "and stop when its checks pass" in the goal (`- Deliver what the request asks.`, `- Stop only when the checks pass`); which files `<architecture>` holds (the brief names them); which files `<design>` holds (`- UI code follows <design>`); "read-only" for the AC test files (`- Never edit an AC test`); "by the test-first rule below" (`- A fix round:` names a `uat` bug); "at gate 3" (the agent knows no gates); "by its items" (no effect); "and `open:` names the rest" (`## Return`); the pointer to `- Workspace writes:` in the commit line (the rule "takes no trailer" stays); "never a version from memory" (the reason of the same line says it).
- `test-writer.md`: "After the unit is done, they are the truth for its behavior", the examples of a wrong reason, and "a wording test breaks on each copy edit" (`test-quality.md`, which its brief gives); "an implementer builds until the tests pass" (the goal of the same file).
- `checker.md`: "Its line names the command and the result" (the goal and the example of `## Return`); the command that removes the worktree (`- Variants:`, `- Read-only:`); "and only a run is evidence" (the line on a text that says that a check passed).
- `build-rules.md`: "Assert what the AC names, never copy wording that no AC names" (`test-quality.md`, which each run reads, and `test-writer.md`).

T-07 (8d5d1dc):

- `build-rules.md`: who a live write reaches, in `## Parts` (the `- Live write:` line of the file, and `live-write.md`); when to read `live-write.md`, in `- Live write:` (the `## Parts` line).
- `agents.md` `- Return shape`: the check of the `result:` line of a checker (`specstral result add` refuses a result without it).
- The `uat` skill: who runs verify (step 8 and `- Agents` of `build-rules.md`).
