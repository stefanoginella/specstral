# CLI and hooks

## CLI

- Thin. TypeScript with erasable syntax only. Node ≥ 24. One zero-dependency ESM bundle built with esbuild and committed. CI checks that the bundle is current.
- Ships as the extensionless `plugin/bin/specstral` (shebang, exec bit) with a sibling `plugin/bin/package.json` `{"type":"module"}`. Claude Code puts the plugin `bin/` on the Bash tool's PATH. Hooks call `${CLAUDE_PLUGIN_ROOT}/bin/specstral` explicitly.
- Version = `plugin.json` version, injected at build. `specstral --version` prints it, and the `status` header shows it.
- Tests: `node:test`.
- Exit codes: 0 = ok, 1 = check failure or refused transition, 2 = usage error. Each refusal or failure message names the rule and the next action. Why: agents learn the rule from the error.

Verbs (8):

| Verb | Job |
|---|---|
| `specstral new <type> [slug] [--in <unit>]`, `specstral new M-###` | Allocate the next global ID. For `I`, `Q`, `R`: also create the file (or folder) from the template, in its initial state, and print `<ID> <path>`. For `B`, and `M` (with `--in I-###`, no slug): print the next ID; the skill writes the row. `new M-###`: create the folder and a `planned` `spec.md` of a milestone row, move the row's `- M-###:` lines from `## Open questions` of the initiative `plan.md` into the `## Open questions` of the new `spec.md` (without the prefix; the plan section goes when it is empty), turn the row into its index row, and print `<ID> <path>`; it refuses when the row is missing or is already an index row. |
| `specstral set <ID> <state> [--approve] [--ac-tests]` | Write the state. Verify the hash, or record a new one with `--approve`. Record the AC-test commit with `--ac-tests` (`work-units.md` `## States`). Refuse wrong transitions. Print `<ID>: <old> → <new>`; with `--approve` add ` (spec_hash <first 12 chars>)`, with `--ac-tests` add ` (AC-test commit <first 12 chars>)`. In workspace mode, `building` (`--ac-tests` too) refuses the refused client items, an unknown client default branch, client changes, and an unlisted client branch commit, and `--ac-tests` records the client HEAD ([workspace flow](workspace-flow.md) `## The start`). |
| `specstral status [ID]` | Derive the current view from the files, the branch names, and the release commits and tags, and print the exact next command. No state file. Line 1: `specstral <version>`; in workspace mode, the workspace line; then the active initiative, its milestones, the quicks that are not released, a `Q-### done "<title>"` line for each `done` quick of an unmerged `q-###-` branch that the working tree does not hold (its `Q-###.md` read on the branch through git, with no checkout), and the unmerged unit branches (a `release-q-###-…` branch of a [combined release](combined-release.md) too), one line each; last line: `Next: <command>`. With an ID, it also lists that unit's open checklist items and blockers. |
| `specstral quote` | The quote check of a review (`review.md` `## Pipeline`). Reads lines `<file>:<line> <quote>` on stdin (`<base>:<file>:<line>` for a line that the diff removed: the file at that commit), and finds each quote as an exact substring within ±5 lines of the line. A path under the workspace path reads the client repo. Prints `quote not found: <file:line>` for each miss, then `quote: <n> found, <m> not found`. Exit 1 on any miss. Why: stdin keeps quotes with `'` or `$(` out of the shell. |
| `specstral target [<arg>]` | Resolve the target of an ad-hoc review ([ad-hoc review](adhoc-review.md) `## Targets`), read-only; its output: `## Verb output` there. Exit 1 on a refusal or an ambiguous name. |
| `specstral baseline <scan\|import\|units\|lookup\|next\|record\|report> [<path>] [--file <report>] [--budget <n>] [--all-lenses] [--max <n>] [--input <file>]` | The deterministic steps of a baseline review: the candidate scan, the import of a SARIF file or a free-form report's normalizer return ([import](baseline-import.md)), the units and the budget, the registry lookup after the user's yes ([checklist](ai-checklist.md)), the spawns that the budget allows, the record of one agent's return (quote check, fingerprint, dedup), and the report, handoff files, and row texts, with one atomic state file per scope ([baseline review](baseline-review.md) `## Verb`). |
| `specstral workspace release <ID>` | The client facts of one release unit in workspace mode, read-only: the client branch, default branch, and remote, whether the client branch is merged, the tag, version file, changelog, and next version ([workspace release](workspace-release.md) `## Verb`). Exit 1 on a refusal. |
| `specstral workspace release Q-### Q-### …` | The client facts of a set of two or more quicks in workspace mode, read-only: the facts of the one-ID form for the client branch of the set (the client release branch with two or more quicks with client commits, that quick's `fix/<slug>` with one, `none` with none) and the highest bump of all the quicks, then one `quick:` line per ID with its `fix/<slug>` branch, whether it is merged, and whether it has client commits ([workspace combined release](workspace-combined-release.md) `## Verb`). Exit 1 on a refusal. |
| `specstral check [ID]` | Lint (below): all `.specstral/` files, or with an ID that unit's files plus duplicate global IDs and the workspace rules (`workspace`, and in workspace mode `workspace-config` and `workspace-trace`). One line per finding, `error\|warn <path>[:<line>] <rule>: <message> Next: <action>`, then `check: <n> errors, <m> warnings`. Exit 1 on any error. |

No `approve`, `commit`, or `review` verbs. Hook scripts are internal subcommands (`specstral hook <name>`), not user verbs.

ID allocation:

- A `mkdir` lock in the git common dir. Why: `.specstral/.local/` is per worktree; the git common dir is shared.
- The max ID of a type is the highest ID that `.specstral/` defines, in the working tree of every worktree (`git worktree list`), in all refs, and in any commit of their history. A definition is the name of a unit file or folder (I, M, Q, R), a row of `## Milestones` in an initiative `plan.md` (M), or a `- B-###:` row of `roadmap.md` outside HTML comments (B). Why: an uncommitted file in one worktree is invisible to the refs, and the history keeps the IDs of removed rows, files, and folders, so IDs are never reused. An ID that only text names does not count. Why: records, research, templates, and decision rows hold sample IDs and IDs of other units, and a counted mention skips numbers.
- A high-water file `specstral-ids` in the git common dir keeps the highest allocated ID per type. The next ID is 1 more than the max of the scan and this file. Why: `new B` writes no file, so the scan cannot see a printed ID until the skill writes its row.

`check` covers:

- Frontmatter: YAML subset, required and unknown fields, valid values.
- States: valid values; `spec_hash` matches for `defined` and `building` units.
- Broken ID references. Duplicate global and local IDs. A known ID is the ID of a unit file or folder, or of a milestone row of an initiative `plan.md`, in the working tree, in each worktree, or in any commit of the history of all refs. A reference to a retired ID (a removed row, file, or folder) gets no finding. An ID that only text names is not known. Why: a decision that removes a row names its ID, and the record stays correct.
- File caps and `## Summary` caps (`file-contracts.md` `## Size caps`).
- Area files: `architecture.md` links each one (warn); each link names an existing area file (error); `architecture/` holds only `<slug>.md` files (warn).
- Design (`milestone-types.md`), warnings: a token value (a hex color or a px value) in `design.md`, outside comments, or in an AC of a `design` milestone; for a `building` `design` milestone with a `.css` token file named in `architecture.md` `## Token file`, a custom property of the token file's `:root` blocks that is missing or has another value in a `:root` block of a mockup (an `.html` file at the top of the milestone's design folder). Why: the values live in one place, and the mockups of the open milestone must equal them.
- Empty sections and template comments, warnings: a `## ` section with no content (a table with only its header is empty), and an HTML comment, in a project file or in a unit file that is not `planned`, except in the hashed text of a unit past `planned` (a milestone `spec.md`, a quick's `## Spec`). Why: the rule lives in a template comment, which is gone before `uat` or `release` empties a section; a fix of hashed text needs a new approval.
- Record siblings ([file contracts](file-contracts.md) `## Record siblings`), in `check` and `check <ID>`: a link in a milestone `report.md` to a `report-<topic>.md` that its folder does not hold (error, rule `sibling-link`); a `report-<topic>.md` in a milestone folder that its `report.md` does not link (warn, `sibling-link`; a link in a code span, a comment, or a fence does not count); a sibling over its cap (warn, `cap`), and its empty sections and template comments (as above); the siblings of a record that, with them, holds at most 30,000 chars (warn, `sibling-needed`); a third linked sibling (warn, `sibling-count`). The cap warning of a milestone `report.md` names the sibling move in its `Next:`.
- A broken workspace, also in `check <ID>` (rule `workspace`, [workspace mode](workspace.md) `## CLI`).
- The workspace flow, in `check <ID>` (rules `workspace-config`, `workspace-default`, and `workspace-trace`, and the mode-off warning of client AC tests, [workspace flow](workspace-flow.md) `## Check`).
- Quick ACs: a quick with more than 3 ACs is an error (`release-and-quick.md` `## quick`); `set Q-### defined --approve` refuses it.
- Section contracts (`file-contracts.md` `## Frontmatter and section contracts`). `uat: yes` on `design` milestones; `uat: no` on `guard`, `spike`, and `docs` milestones.
- AC traceability, for `feature` units that are `done`, `released`, or `building` with an AC-test commit recorded under the current approval: each AC that is not superseded has at least one test file (paths in `testing.md`) that references its full ID (`acceptance-and-tests.md` `## Acceptance criteria`). A `(supersedes …)` marker names an AC of a `done` or `released` unit. In workspace mode, through the map lines of `## AC tests`, and the tamper check below on the client history ([workspace flow](workspace-flow.md) `## AC tests`).
- Tamper check, for `feature` units while `building` and at the `set done` transition; never on `done` or `released` units:
  - each recorded AC-test commit is in the history of `HEAD`, and touches only test files (paths in `testing.md`);
  - each AC test file (a test file in those commits) was last changed in a recorded AC-test commit, and has no uncommitted change. It still exists, unless a recorded AC-test commit deleted it. Why: an approved AC-test fix can remove a test.

`status` next command. The rows are ordered: the first match wins.

| # | Situation | Next command |
|---|---|---|
| 0 | An unmerged `specstral-setup` branch exists | merge its PR (gate 2), then run `status` again |
| 1 | No `.specstral/config.yaml` | `/specstral:setup` |
| 2 | A broken workspace ([workspace mode](workspace.md) `## CLI`) | `/specstral:setup` |
| 3 | An unmerged `release-q-###-…` branch exists, the current one first, else the first by name, from any branch (a combined release that stopped, before or after its release commit, [combined release](combined-release.md) `## Resume`; M-024 D-13); or the latest `chore: release v<version>` commit in the history of the current branch has no tag `v<version>` (a release stopped after its release commit, `release-and-quick.md` `## release`) | `/specstral:release <IDs>`: the quick IDs of the branch name, in its order; else the ID of each `Refs:` trailer of that commit, in trailer order |
| 4 | A quick is `planned`, `defined`, or `building` | `/specstral:quick Q-###` (resume) |
| 5 | The first not-done milestone of the active initiative is `planned` | `/specstral:define M-###` |
| 6 | … is `defined`; or `building` with open checklist items; or `building` with `uat: no` | `/specstral:build M-###` |
| 7 | … is `building`, checklist closed, `uat: yes` | `/specstral:uat M-###` |
| 8 | The active initiative has all milestones `done`, or a quick is `done`, or the current branch is an unmerged unit branch whose unit is `released` (a release to resume, `release-and-quick.md` `## release`) | `/specstral:release <ID>` |
| 9 | An unmerged unit branch exists, and the current branch is not one | Two or more unmerged `q-###-` branches hold a `done` quick: `/specstral:release <their IDs, in ID order>` (a combined release, M-024 D-03). Else `git switch <branch>`: the first unmerged `q-###-` branch by name, else the first unmerged branch. Why: `status` reads only the working tree, so a quick's other states show only on its branch, and a quick comes before the initiative (rows 4, 8) |
| 10 | Otherwise | `/specstral:plan` |

Milestone order = the row order of the initiative's `## Milestones` table: `status` lists the milestones in it, and its first not-done milestone (rows 5 to 7) is the first in it. A milestone folder with no row (a `check` error) follows the rows, in ID order. Why: a re-plan puts a new milestone where it belongs, and no milestone is renumbered. The milestones of an initiative are its rows and its folders: a full row is `planned`, and `status` marks its line with `row`. `set` refuses a milestone that is only a row (next: `/specstral:define M-###`), and an initiative goes to `released` only with no full row left.

`check` on milestone rows: the `## Milestones` table contract; a full row has a valid slug, type, and rigor, and no folder; an index row has a folder with the same slug; each milestone folder has a row; no row ID twice; a `- M-###:` line in `## Open questions` names a full row of the same initiative.

## Hooks

- `commit-msg`: a self-contained script (no CLI call), installed by setup into `.git/hooks/` or the project's hook manager. Checks `git.md` `## Commits`. Why: git runs it outside Claude Code, where the plugin `bin/` is not on PATH.
- `Stop` (in the `build` and `quick` skill frontmatter): `specstral hook stop`.
  - Acts only while the unit is `building`. Why: gate 1 must be able to wait for the user.
  - Blocks the stop when the unit's `## Checklist` has open items and `## Blockers` is empty. A pending gate-3 question is a blocker (`define-build-uat.md` `## build`).
  - Allows the stop, and does not count it, while the session has background work: a spawned agent, a background command, or a monitor. Claude Code: the hook input's `background_tasks` lists at least one object entry, whatever its `type` or `status` (the list holds only in-flight work). Why: the work's end or event restarts the session (`prompt-rules.md`), so a blocked stop would make the session poll. A missing, empty, or malformed `background_tasks` keeps the checklist rule: a bad optional field must not turn the continuation off. A process that runs for the whole session (a dev server) also allows the stop, so the build rules start a background command or a monitor only to wait for it, give a command that can hang a time limit, and stop one that the session no longer waits for before it ends the turn (`prompt-rules.md`).
  - Counts its own continuations per session in `.specstral/.local/`, and allows the stop after 3 in a row. The count resets on each user prompt, and on each restart by a background task's end or event (the hook input then has `stop_hook_active` false). Why: the platform cap is 8, so Specstral counts its own 3.
  - Fails open on bad input.
- `PreToolUse` (in the `build` and `quick` skill frontmatter, for the file edit tools): `specstral hook pre-tool-use`.
  - Denies an edit of an AC test file of a `building` `feature` unit that has an AC-test commit recorded under its current approval. The reason names the file and tells the agent to write a `Gate 3:` blocker and ask. After a new approval, edits are allowed until the next `--ac-tests` record. In workspace mode, a client AC test file too ([workspace flow](workspace-flow.md) `## AC tests`).
  - Edits through Bash are not seen. Edits by spawned agents are not seen either: a skill hook fires only for the main session. So the session runs `specstral check <ID>` after each test writer or implementer run, and the tamper check is the backstop.
  - Fails open: any error or bad input allows the edit. Why: a broken hook must never trap a session.
- Both hooks fail open, with exit 0 and no output, when the working directory cannot be read (a macOS privacy denial). Why: a crash before the hook code gives the host a stack trace and exit 1 (Q-020).
