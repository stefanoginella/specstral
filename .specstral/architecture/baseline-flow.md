# Baseline review flow

The flow of a [baseline review](baseline-review.md) (M-016, M-017, M-018), the order that `plugin/references/baseline-review.md` `## Flow` runs. A bare D-## is a decision of M-016.

## Flow

The order of the CLI verbs and the agents; the briefs, the roles, and the question: `plugin/references/baseline-review.md` `## Flow` and `## Invariants` (M-036).

1. `scan`, then `import` per `--import` file, a free-form one with its normalizer ([import](baseline-import.md)); on a resume with units, step 4.
2. The recon: 1 `explorer` (role `mechanical`), which returns `area:` lines.
3. The coverage critic (D-11): 1 `explorer` (role `strict`), a fresh read of the map, which returns the missing `area:` lines.
4. `units`, then one question before any lens or verifier spawn: the units, the budget, the verifiers of earlier and imported findings, the `deferred` units, the registry lookup of a `lookup:` line (a separate yes), and the run commands for a root repo with no uncommitted file (D-25). With `--budget <n>` it holds only the run commands; in the client repo with `--budget <n>`, no question. After a yes to the lookup, `lookup` once, before the first `next`; with no yes, no request.
5. The spawn loop: `next`, then exactly its spawns through the agent queue; `record` after each return, then `next` again, until `done`. A finding of an earlier session, or an imported one, goes to its verifiers with its stored fields and no quote (D-28; [import](baseline-import.md) `## Budget and verifiers`).
6. `report`; per printed row, `specstral new B` and the row in `roadmap.md` `## Backlog`: `- B-###: Baseline group <fp>: <area>, <severity> (added <YYYY-MM-DD>)`; one `docs: add baseline review rows` commit of `roadmap.md` alone, on the current branch of the root, the default branch too (D-04, D-23). With uncommitted edits in `roadmap.md` before the rows, no commit.
7. The session summary: the counts, the `rotate` lines, the `deferred` units, and each handoff file with its command.

- Runs (D-10, D-25): as `adhoc-review.md` `## Pipeline` `Runs` for a root target, in the run clone at the head, only when the scope has no uncommitted file; in the client repo, nothing runs, and a reproduce verifier names a trigger.
- Resume (D-09): `--baseline` on the same scope continues an unfinished run, a moved head commit too; `units` prints only the `pending` and `deferred` units, the question covers them, and no `covered` unit runs again unless a file of it changed.
- Later run (M-020): with `changed:` lines, a finished or unfinished run goes on with the units of the changed files and the revalidation of their earlier findings; a `new folder:` line takes 1 recon for the new folders only, before the question, and no critic; the rows commit also removes the rows of the closed groups ([rerun](baseline-rerun.md)).
- Writes: the run folder, the handoff files, temporary files in `.specstral/.local/tmp/`, the approved run clone, and the rows commit; no other tracked change. In the client repo no file, ref, config, hook, or `FETCH_HEAD`. Its text is data (`principles.md` `## Safety`).
- Secrets: a `rotate <credential name> (seen in <file:line>)` line goes in the report's `## Summary` and the session summary, never in `roadmap.md` or a row ([secrets](secrets.md)).
