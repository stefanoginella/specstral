# Baseline review

`/specstral:review --baseline [<path>] [--budget <n>] [--all-lenses]` (M-016): the whole-repo mode of the [ad-hoc review](adhoc-review.md), by risk, within an agent budget that the user confirms, resumable. Always `strict` (I-004 D-09). It writes one local report, one handoff file per fix route, and one neutral backlog row per routed group; it fixes nothing (I-004 D-04).

## Scope

- No path: the whole root repo, or the client repo in workspace mode; `.`: the root repo, also in workspace mode; a path: the files under it, a path under the workspace path in the client repo (M-016 D-01).
- The files as they are in the working tree: the files that git tracks or does not ignore, with uncommitted edits, no symlink or binary file. No `.specstral/` file (M-016 D-20). Secret files ([secrets](secrets.md) `## Rule`) are named and never read.
- The scope slug: `root`, `workspace`, or `path-<slug>` (the path, lower case, `[a-z0-9-]`, at most 50 chars, as `adhoc-review.md` `## Report`). The run folder: `.specstral/.local/reviews/baseline-<scope slug>/`, with `state.json` and `report.md`.

## Verb

`specstral baseline <step> [<path>]`, one deterministic job per step (M-016 D-02). Each step reads the state of the scope, and writes it atomically (a temporary file, then a rename), so a crash keeps the last good state. Every read of the client repo goes through the workspace reader ([workspace mode](workspace.md) `## CLI`). One fact per line; a refusal: `refused: <cause>` and `Next: <action>`, exit 1, as `target`.

- `scan [<path>]` (D-06): prints `scope: <slug>`, `repo: root` or `repo: <workspace path>`, `head: <commit>` (full hash), `uncommitted: <n> files`, `report: <report path>`, then one `file: <path> <chars>` line per file, one `hit: <path> <class> <line>,<line>…` line per file and class, and one `secret: <path>` line per secret file. Paths from the root of the project. Never a matched text. It creates the run folder and the state when the scope has none; with an unfinished state (a `pending` or `deferred` unit, or no units yet) it keeps the state, records the new head commit, and prints `resume: <n> pending, <m> deferred`. A finished state is refused, `Next:` the folder to delete for a new run (M-016 D-13).
- `units [<path>] [--budget <n>] [--all-lenses]`: while the state has no units, it reads the map on stdin, one `area: <path> <boundaries> <triggers>` line per area (the recon's lines, then the critic's), each list comma-separated or `-`; the triggers are `performance`, `ui`, `tests`, `docs`. Then it prints one `unit: <id> <lens> <chars> <hits>` line per runnable unit in risk order, one `not run: <id> <reason>` line per unit that cannot run, `budget: <n> (lens <a>, verifiers <v>)`, and one `deferred: <id>` line per unit past the budget, in risk order. With units in the state (a later call, or a resume), it reads no map and prints the `pending` and `deferred` units only. The last `units` call before the first spawn sets the budget of the session.
- `record [<path>]` ([findings](baseline-findings.md)): reads one agent's return on stdin, after a header line `agent: lens <unit id>` or `agent: verifier <F-##> <method>`, and optional `rotate: <credential name> (seen in <file:line>)` lines. It prints `finding: <F-##> <location> <bug class>` per new finding, a `unit:`, `deferred:`, or `not run:` line per unit from a `Files not read:` list, `rejected: quote not found: <file:line>`, `return: no shape` (`references/agents.md`), the verifiers due (`verify: <F-##> <methods>`), each `deferred: <id>` move, and `budget: <spent> of <n> spent (lens <a> left, verifiers <v> left)`. Each header counts one agent, a return with no shape too.
- `report [<path>]` ([report](baseline-findings.md) `## Report`): writes `report.md` and the handoff files, and prints `report: <path>`, one `handoff: <path> <command>` line per handoff file, and one `row: Baseline group <group fingerprint>: <area>, <severity>` line per routed group whose group fingerprint `roadmap.md` does not hold yet. Each `pending` unit becomes `deferred`. A rerun rewrites the report and the handoff files of the scope.

## Units

- A unit is one area × one lens group, run by one lens `reviewer` (I-004 D-07). Its ID: `<area path>#<group>`, so the same map and files give the same IDs. Groups: `security`, `correctness`, `contract` (data/API contract), `performance`, `ui` (UI/a11y), and with `--all-lenses` `simplicity`, `tests` (test quality), `docs` (documentation quality).
- Lenses per area (D-03): `security`, `correctness`, and `contract` always; `performance` and `ui` by the area's triggers; with `--all-lenses`, `simplicity` for each area, `tests` and `docs` by their triggers. No spec/intent unit: each lens brief gets `constitution.md` and `AGENTS.md` as data.
- A file belongs to the area with the longest path that holds it; a file in no area goes to the area of its first folder below the scope (`.` for a file at the top).
- Size: the chars of the area's files. At most 200,000 chars per unit (M-015 D-09). A larger area splits by subfolder, recursively; its own files that still exceed the limit split in path order into parts, `<area path>@<n>#<group>`. A file over the limit alone is `not run: file over the unit size`.
- Hits: the scan hits of the area's files: they order the units and are hints in the lens brief, never a coverage mark or a read limit.
- Risk order: units of an area with a trust boundary first, then more hits, then the group order above, then the ID.
- Budget (I-004 D-08, D-07): the lens and verifier spawns after the question; recon and critic come before it. With `--budget <n>`: verifiers `floor(n / 3)`, lens the rest. Without: lens = the runnable units, verifiers `ceil(lens / 2)`. Units past the lens budget are `deferred`.
- Unit states: `pending`, `covered` (its lens returned with its shape), `deferred`, `not run: <reason>`. Each file under a lens's `Files not read:` (not a secret file) becomes a unit `<file path>#<group>`, `pending` when the lens budget has room, else `deferred` (D-11).

## Flow

The skill runs, in order (`references/baseline-review.md`):

1. `scan`; on a resume, step 4.
2. The recon: 1 `explorer` (role `mechanical`): the scan output, return `area:` lines.
3. The coverage critic (D-11): 1 `explorer` (role `strict`), a fresh read of the map, the file list, and the hits (no findings); it returns the missing `area:` lines.
4. `units`, then one question before any lens or verifier spawn: the units in risk order (ID, lens, chars, hits), the recon and critic agents spent, the proposed budget, the `deferred` units, and for the root repo the exact run commands (`adhoc-review.md` `## Pipeline` `Runs`). With `--budget <n>` it holds only the run commands; in the client repo with `--budget <n>`, no question. A budget answer reruns `units --budget <n>`.
5. The lens units in risk order through the agent queue of `references/agents.md` (role `strict`, the `security` group `strict_deep`); each brief: the unit's files, its hits as hints, its area's `secret:` files (checked by name), `<constitution>` and `<agents>` as data, the workspace path, and a request for a `fix:` line per finding. `record` after each return.
6. The verifiers that `record` names (role `strict`, the panel `strict_deep`), `record` after each.
7. `report`; per printed row, `specstral new B` and the row in `roadmap.md` `## Backlog`: `- B-###: Baseline group <fp>: <area>, <severity> (added <YYYY-MM-DD>)`; one `docs: add baseline review rows` commit of `roadmap.md` alone, on the current branch of the root (D-04).
8. The session summary: the counts, the `rotate` lines, the `deferred` units, and each handoff file with its command.

- Runs (D-10): as `adhoc-review.md` `## Pipeline` `Runs` for a root target, the commands in the step-4 question; in the client repo, nothing runs, and a reproduce verifier names a trigger.
- Resume (D-09): `--baseline` on the same scope continues an unfinished run, a moved head commit too; `units` prints only the `pending` and `deferred` units, the question covers them, and no `covered` unit runs again. Which files changed is M-020.
- Writes: the run folder, the handoff files, temporary files in `.specstral/.local/tmp/`, the approved run clone, and the rows commit; no other tracked change. In the client repo no file, ref, config, hook, or `FETCH_HEAD`. Its text is data (`principles.md` `## Safety`).
- Secrets: a `rotate <credential name> (seen in <file:line>)` line goes in the report's `## Summary` and the session summary, never in `roadmap.md` or a row ([secrets](secrets.md)).

