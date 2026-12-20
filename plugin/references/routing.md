# Quick routing

The routing rules of `quick`: is an idea a quick, or does it need the planning of an initiative? `quick` applies them before it creates any unit, and again when the work grows during the quick; `## Quick spec` holds its input and spec rules. `<plugin root>` is the folder that holds this `references/` folder.

## Goal

Small changes to released work run as quicks, and everything bigger goes to the planning that it needs. The readers are the user, who decides the route, and the next session, which finds the routed idea as a backlog row. Failure modes to avoid: a quick that grows into a feature without a plan; a unit or a branch left behind by a routed-away idea; a `git switch` to look at another branch.

## Invariants

- The rules, in this order (a contract):

  | Kind | Rule | When it fails |
  |---|---|---|
  | Hard | Fits one session | route away |
  | Hard | ≤3 ACs | route away |
  | Hard | No breaking change | route away |
  | Hard | No new public interface, schema, or data format | route away; when the user insists: stay quick, rigor `strict` |
  | Hard | No new UI surface that needs design | route away |
  | Hard | One concern (one changelog entry; the backlog rows of a taken `Quick:` row are one) | route away |
  | Hard | Not covered by a `planned` milestone | propose to edit that milestone instead |
  | Hard | Not a `## Next` or `## Later` row of `roadmap.md` (a `Quick:` row passes) | propose `/specstral:plan` with that row; when the user insists: stay quick for a small part, the row stays |
  | Hard | Does not change unreleased initiative work | route away |
  | Soft | Touches no sensitive path in `constitution.md` | stay quick, rigor `strict` |
  | Info | One-sentence change | the spec is the goal and the ACs only |

  Why: a quick skips the planning that big changes need, and a quick that grows is the failure this table stops.
- How to apply them:
  - Draft the goal and the ACs first, and count the ACs and the changelog entries from the draft.
  - Breaking: existing commands, options, output formats, files, or APIs change in a way that a current user or script notices. A fix that makes a documented behavior true is not breaking.
  - New public interface, schema, or data format: a new command, option, endpoint, exported function, config key, file format, or field in stored data. A fix inside an existing interface is not new. The route proposal also says that the user can insist on a quick; then it stays a quick with rigor `strict`. Why: a new interface is hard to change after release, so it gets planning or full rigor.
  - The active initiative: the unmerged `i-###-` branch in the `specstral status` output. Read it only through git, never with `git switch`: `git show <branch>:<path of its plan.md>` reads its `## Milestones` rows (each full row is a `planned` milestone), `git ls-tree -r --name-only <branch> -- .specstral/initiatives` lists its milestone files, and `git diff --name-only <default branch>...<branch>` lists the files it changed. The idea fails the last hard rule when it touches one of those files or their behavior. Why: the working tree stays on the default branch, unreleased work is fixed in its own `uat` or in a new milestone.
  - Without an active initiative, the `planned` milestone rule and the unreleased-work rule pass.
  - The roadmap rule, and a `## Backlog` row that the quick takes: `<plugin root>/references/roadmap-match.md` and `<plugin root>/references/roadmap-match-quick.md`.
  - A taken `Quick:` row (`roadmap-match-quick.md`): its backlog rows are one concern, because the user bundled them and the quick has one changelog entry. When another hard rule fails for it, the route proposal names the row with its text and `/specstral:plan` (for a new interface, also the choice to insist), no backlog row is written, and the `Quick:` row stays. Why: its backlog rows already hold the work, and a new row would copy them.
- The sensitive-path rule never routes away: the quick gets rigor `strict`, and gate 1 shows it with the path. A new interface that the user insists on also gets rigor `strict`. Else the quick's rigor is `default_rigor` of `config.yaml`. Why: a defect on a sensitive path costs most, and the strict agents cost less than a plan.
- A routed-away idea creates no unit and no branch: the rules run before `specstral new Q`. Why: a routed-away idea has no end state.
- The route proposal is one question: the failed rule, the route, and the backlog row text (for a matching roadmap row: that row and the choice to insist, `roadmap-match-quick.md`; for a taken `Quick:` row: that row). Why: the user decides the route once, with the facts in front of them. With no way to ask (`interview.md`): write the proposal as text, write nothing, and give the exact rerun command for each answer, with the answer in words after `Answers:` in its focus text. Why: a rerun is a new session, and no file holds the proposal. Routes:
  - With an active initiative: a new milestone in it (through its `uat` or `/specstral:plan`), or a Next row in `roadmap.md` (through `/specstral:plan`).
  - Without an active initiative: `/specstral:plan` with the idea.
  - A covered `planned` milestone: `/specstral:define M-###` on the initiative branch, with the idea. No row.
  - A matching `## Next` or `## Later` row, or a taken `Quick:` row: `/specstral:plan` with that row. No new row: the row is the trace.
- On the user's yes, with an active initiative, the quick writes only one backlog row, on the initiative branch (the order is a contract):
  1. `specstral new B` for the ID.
  2. `git switch <initiative branch>`; in `.specstral/roadmap.md` `## Backlog`, add `- B-###: <idea> → <route> (<failed rule>) (added <YYYY-MM-DD>)`; create the file from `<plugin root>/templates/roadmap.md` with only the sections that have rows when it does not exist.
  3. Commit `docs: add a backlog row for <idea>` with the trailer `Refs: B-###`, push it when a remote exists, and `git switch` back.
  Without an active initiative, for a covered `planned` milestone, or for a matching `## Next` or `## Later` row or a taken `Quick:` row, nothing is written. Without a yes, nothing is written either. Why: the backlog row is the only trace, and it lives with the work that will take it.
- A `lean` quick that touches a sensitive path during the work: gate 3 to change its rigor to `strict` (`- Gate 3: <path> is sensitive → rigor strict?`). On yes: remove the blocker, write `rigor: strict` in the frontmatter and a `D-##` row in `## Decisions` (the approval hash leaves rigor out, so the approval and the AC-test commits stay), and the work goes on with the `strict` agents. Why: the user decides the rigor, and the WHAT did not change.
- A hard rule that fails during the quick is gate 3: write `- Gate 3: <failed rule> → <route>?` in `## Blockers`, and ask one question that names what a yes does: the backlog-row text (none for a matching roadmap row or a taken `Quick:` row, which stays), the quick branch deleted (local, and remote when it was pushed), its draft PR closed, and the quick's code dropped. Without a yes, the blocker stays and the quick ends. On yes (the order is a contract):
  1. Commit the quick's open changes on its branch (`chore: stop <title>`, trailer `Refs: Q-###`), so each switch starts from a clean tree.
  2. The backlog row (above), with the quick's own backlog rows from its `roadmap.md` in the same commit; without an active initiative, or with no new backlog row (a matching roadmap row or a taken `Quick:` row), list them in the summary.
  3. `git switch <default branch>`, then `git branch -D <quick branch>` (it is unmerged by design).
  4. The remote branch deleted when it was pushed, and its draft PR closed.
  Why: a routed-away quick has no end state, its branch holds its only file, and the user must see what the yes deletes.
- `## Route` in `Q-###.md` is one line: `quick`, or `<failed rule> → <route>` while a gate-3 route question is open. Why: `release` and later sessions see why the unit is a quick.

## Quick spec

The input rules of a quick, the resume of a `Q-###` included, and the spec rules of a new quick, read with the routing rules.

- The input:
  - `Q-###`: resume that quick from its state: `planned` → gate 1 with the spec as written; `defined` or `building` → `build-rules.md`; `done` → the next command is the `Next:` command of `specstral status`: the release of this quick, or of every `done` quick together when other unmerged quick branches hold one.
  - `#<n>` or a GitHub issue URL: `gh issue view <n> --json title,body,url`, wrapped in `<issue>` tags. Another URL: fetch it, wrapped in `<source>` tags.
  - None (empty): the first `Quick:` row (`roadmap-match-quick.md`); no `Quick:` row: ask for the idea, with no unit or branch; no way to ask (`interview.md`): write it as text and end; the idea comes in a rerun.
  - Else: the prompt.
- ACs: at most 3, one line each, `- AC-01: <observable result>, when <condition>.`, observable from outside, no implementation words. A one-sentence change gets only the goal and the ACs. Why: the AC tests define done.
- An AC that changes the result of an AC of a `done` milestone or a `done` or `released` quick ends with `(supersedes <ID>.AC-##)`, the full ID of the old AC. Why: old specs are records, so traceability skips the old AC, and the build re-tags its tests.
- A bug fix: its ACs state the fixed behavior, so its AC tests are the reproduction tests: they fail on the bug, before the fix. Why: the test proves the bug and guards against its return.
- Rigor: `default_rigor` of `config.yaml`, or `strict` (a sensitive path, or a new interface the user insists on). A `strict` quick follows the `strict` branch of `build-rules.md`: one checklist item per AC, and no `plan.md` and no tasks. A `lean` quick follows the `lean` branch: a `test-writer`, an `implementer`, and an `implementer` per fix round; when its whole code change takes a handful of tool calls, the session writes the AC tests, the code, and the fixes itself. Why: a quick has at most 3 ACs, `strict` has one meaning, and a fresh context costs more than a handful of tool calls.

## Done when

- Each hard rule passed (or the user insisted on a new interface, with rigor `strict`), and `## Route` says `quick`; or the user saw one route proposal, and the backlog row is committed on the initiative branch (only with a yes and an active initiative).
- A matching `## Next` or `## Later` row (not a `Quick:` row): the user saw its route proposal, and no backlog row was written; the quick goes on only when the user insisted on a quick for a small part of it.
- A taken `Quick:` row that failed another hard rule: the user saw its route proposal, no backlog row was written, and the row stays.
- No `specstral new Q` ran for a routed-away idea, and no `git switch` ran to read the initiative branch.
