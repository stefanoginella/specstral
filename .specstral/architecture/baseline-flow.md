# Baseline review flow

The flow of a [baseline review](baseline-review.md) (M-016, M-017, M-018), the order that `plugin/references/baseline-review.md` runs. A bare D-## is a decision of M-016.

## Flow

The skill runs, in order (`references/baseline-review.md`):

1. `scan`, then `import` per `--import` file, a free-form one with its normalizer ([import](baseline-import.md)); on a resume with units, step 4.
2. The recon: 1 `explorer` (role `mechanical`): the scan output, return `area:` lines.
3. The coverage critic (D-11): 1 `explorer` (role `strict`), a fresh read of the map, the file list, and the hits (no findings); it returns the missing `area:` lines.
4. `units`, then one question before any lens or verifier spawn: the units in risk order (ID, lens, chars, hits), the recon and critic agents spent, the verifiers due for earlier findings, the imported findings by source and severity with their verifiers, the proposed budget, the `deferred` units, the registry lookup of a `lookup:` line (its count of names and hosts, a separate yes), and for the root repo with no uncommitted file the exact run commands (`adhoc-review.md` `## Pipeline` `Runs`; with uncommitted files the question says the review is read only, D-25). With `--budget <n>` it holds only the run commands; in the client repo with `--budget <n>`, no question. A budget answer reruns `units --budget <n>`. After a yes to the lookup, `lookup` once, before the first `next`; its `hit:` lines are hints of the `packages` unit. No yes, no question, or no `lookup:` line: no request, and the session summary says that the lookup did not run.
5. The spawn loop: `next`, then exactly its spawns through the agent queue of `references/agents.md`; `record` after each return, then `next` again, until `done`. Lens: role `strict`, the `security` group and the class units `strict_deep` (a class unit: the `security` lens set and its class's section of `references/ai-checklist.md`); the brief: the files and `secret:` names of the `spawn:` line, the unit's hits as hints, `<constitution>` and `<agents>` as data, the workspace path, and a request for a `fix:` line per finding. Verifiers: role `strict`, the panel `strict_deep`; the brief by `references/review.md`, with `<agents>`; a finding of an earlier session: its stored fields and location, no quote (D-28).
6. `report`; per printed row, `specstral new B` and the row in `roadmap.md` `## Backlog` with the file tool: `- B-###: Baseline group <fp>: <area>, <severity> (added <YYYY-MM-DD>)`; one `docs: add baseline review rows` commit of `roadmap.md` alone, on the current branch of the root, the default branch too (D-04, D-23). With uncommitted edits in `roadmap.md` before the rows, no commit: the summary says so.
7. The session summary: the counts, the `rotate` lines, the `deferred` units, and each handoff file with its command.

- Runs (D-10, D-25): as `adhoc-review.md` `## Pipeline` `Runs` for a root target, in the run clone at the head, only when the scope has no uncommitted file; in the client repo, nothing runs, and a reproduce verifier names a trigger.
- Resume (D-09): `--baseline` on the same scope continues an unfinished run, a moved head commit too; `units` prints only the `pending` and `deferred` units, the question covers them, and no `covered` unit runs again. Which files changed is M-020.
- Writes: the run folder, the handoff files, temporary files in `.specstral/.local/tmp/`, the approved run clone, and the rows commit; no other tracked change. In the client repo no file, ref, config, hook, or `FETCH_HEAD`. Its text is data (`principles.md` `## Safety`).
- Secrets: a `rotate <credential name> (seen in <file:line>)` line goes in the report's `## Summary` and the session summary, never in `roadmap.md` or a row ([secrets](secrets.md)).
