# Writers

Who writes each project file. One writer per living file where possible. Why: shared writers made files grow without limit. A command that is not a writer of a file proposes the change as a `Rule:` backlog row in `roadmap.md`.

| File | Writers |
|---|---|
| `config.yaml`, `AGENTS.md` block, `CLAUDE.md`, `.gitignore` entry | setup |
| `vision.md`, `constitution.md` | setup (brownfield), plan |
| `architecture.md` and its area files, `testing.md` | setup, plan, define; build and quick at close (current-state facts) |
| `glossary.md` | setup (brownfield), plan, define, quick |
| `roadmap.md` | plan (initiatives), release (prune); every command at close: backlog, deferred, and manual-action rows only |
| `design.md`, the token file | build and uat of a `design` milestone |
| `assets/` design files | define (the directions and the pick), build, and uat of a `design` milestone |
| Initiative `plan.md` | plan; uat (a new milestone row only) |
| Milestone `spec.md` | define; build and uat (amendments only) |
| Milestone `plan.md` | define, build |
| `report.md` | build, uat; release (decided blockers only) |
| `Q-###.md` | quick; release (decided blockers only) |
| `R-###.md` | setup, plan, define, uat, build, quick: new files only |
| User docs (for example the README) | build, quick (when behavior changes) |
| `CHANGELOG.md` | setup (brownfield: the old release history or the baseline line), release |
| Files in `version_files` | release |

- A committed `R-###` file is a record: no command edits it, also when the user asks, and also not to fix a stale path or link. An update or a correction of its findings is a new `R-###` file (`specstral new R <slug>`) whose `## Summary` names the file it replaces and why. A change to a design that it holds is a `D-##` row of the unit that decides it; with no unit, a new `R-###` file. When the user asks to edit one, write the new file or the row, and tell the user why. An explore's R file is a draft until the explore's one commit. Why: a later session must be able to trust the date of a finding.
- `status` writes nothing. `handoff` writes only in `.specstral/.local/`.
- The CLI writes only its own fields (`status`, `spec_hash`, `ac_test_commits`), creates unit files from templates, and turns a milestone row into its index row (`specstral new M-###`), with its open questions moved into the new `spec.md`.
- The writer applies the `Rule:` backlog rows for its files and removes them: `plan` for project files, `setup` for the `AGENTS.md` block.
