# Doc fates

The brownfield doc fates and the line fixes of `setup` ([setup and plan](setup-and-plan.md) `## setup`): each old doc gets one owner or leaves, and no agent-file line repeats or contradicts `.specstral/`. The rules, the batch-2 question, and the setup commit: `plugin/references/setup-docs.md` `## Invariants` (M-036). The contracts:

- Setup lists each doc that it read, with a proposed fate, in batch 2, and changes or deletes a doc, a history file, or a line only after the user's yes, in the setup commit. Why: the docs belong to the user, and an old doc that disagrees with `.specstral/` is a contradiction (`principles.md` `## Artifacts and context`).
- The fates: a user doc stays, and build keeps it true (`define-build-uat.md` `## build`); research with lasting value becomes an `R-###` file; facts that are still true go into the `.specstral/` files (`project-files.md` `## File jobs`); a record stays with the top line `Record of <date>. Not current.`, or is deleted; design files stay as the input of the first design milestone (`milestone-types.md`). No fate keeps a second copy of a fact, and no ID of the Specstral form goes into `.specstral/`.
- A doc that git does not track, or that has uncommitted changes, stays in the run and out of `kept_docs`. Why: no commit holds its current text.
- The setup commit body names each deleted doc with `git show <commit>:<path>`, and each link to it is removed or points to its `R-###` file, never in a committed `R-###` file (`project-files.md` `## Writers`). Why: git keeps the old text, and a user doc must not link to a missing file.
- `kept_docs` in `config.yaml` lists each committed doc that stays, and each kept or renamed history file; a rerun asks only about the others. Why: a rerun repairs; it does not ask again about a doc the user kept.

## Release history

The old release history of a brownfield project gets one home: `CHANGELOG.md`. Why: a reader finds each version in one place, and `release` adds its sections above the old ones. Setup finds it by content, in docs, `v*` tag messages, and GitHub release bodies, and proposes a fate per history file or section: convert, rename, or keep a file; move or keep a section; import old notes, or write the baseline line, which names the current version and where the older notes are. History in Keep a Changelog format needs no question. No word of the user's history changes. The fates: `plugin/references/setup-docs.md` `## Invariants`.

## Line fixes

Each setup run checks the lines of the agent files (`AGENTS.md` outside the managed block, `CLAUDE.md`, `.claude/CLAUDE.md`, and each `AGENTS.md` or `CLAUDE.md` in a subfolder) against the managed block and the current-state `.specstral/` files, never the records, so that a rule has one home. A copy gets delete; a conflict gets delete, move, or keep, with move only into a file that setup writes (`project-files.md` `## Writers`); a line whose rule has no home is not listed. A kept line is listed again on each rerun; no config key records it. The rules and the batch-2 options (Q-005.D-10): `plugin/references/setup-docs.md` `## Invariants`.

- The agent files of a client repo in workspace mode get no line fix: adopt or ignore, and the file never changes ([workspace mode](workspace.md) `## Client agent files`).
