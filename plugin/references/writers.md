# Writers

Who writes each project file. One writer per living file where possible. Why: shared writers made files grow without limit. A command that is not a writer of a file proposes the change as a `Rule:` backlog row in `roadmap.md`.

| File | Writers |
|---|---|
| `config.yaml`, `AGENTS.md` block, `CLAUDE.md`, `.gitignore` entry; in workspace mode, the `claudeMdExcludes` entry of the root `.claude/settings.json` | setup; handoff only the `.gitignore` entry, when it is missing, uncommitted |
| `vision.md`, `constitution.md` | setup (brownfield), plan |
| `architecture.md` and its area files, `testing.md` | setup, plan, define; build and quick at close (current-state facts) |
| `glossary.md` | setup (brownfield), plan, define, quick |
| `roadmap.md` | plan (initiatives; the rows it takes, a taken `Quick:` row included, each taken `B-###` in the other `## Next` and `## Later` rows, and a `Quick:` row with no ID left), release (prune); every command at close, except triage: backlog and manual-action rows only; quick: the IDs and rows of `Quick:` rows of `## Next`, only to remove them; review (`--baseline`): its backlog rows only; triage: the rows of `## Next` and `## Later`, the reject of a backlog or `## Later` row, the merge of related backlog rows, the new text and the ` Checked:` date of a checked row, the move of a row of another section to `## Backlog`, a `rotate` row, the new backlog row of each kept idea of its input, and the ` Source: <ref>.` appended to a matching row, only as the user approved them, in one `docs` commit on the default branch |
| `design.md`, the token file | build and uat of a `design` milestone |
| `assets/` design files | define (the directions and the pick), build, and uat of a `design` milestone |
| Initiative `plan.md` | plan; uat (a new milestone row only) |
| Milestone `spec.md` | define; build and uat (amendments only) |
| Milestone `plan.md` | define, build |
| `report.md` and its siblings `report-<topic>.md` | build, uat; release (decided blockers only) |
| `Q-###.md` | quick; release (decided blockers only) |
| `R-###.md` | setup, plan, define, uat, build, quick: new files only |
| User docs (for example the README) | build, quick (when behavior changes) |
| `CHANGELOG.md` | setup (brownfield: the old release history or the baseline line), release |
| Files in `version_files` | release |

- A committed `R-###` file is a record: no command edits it, also when the user asks, and also not to fix a stale path or link. An update or a correction of its findings is a new `R-###` file (`specstral new R <slug>`) whose `## Summary` names the file and the findings it replaces, and why; the findings it does not name stay true. A change to a design that it holds is a `D-##` row of the unit that decides it; with no unit, a new `R-###` file. When the user asks to edit one, write the new file or the row, and tell the user why. Before you use a finding of an R file, search `.specstral/research/` for its ID: a newer R file that names it replaces the findings it names. Why: a later session must be able to trust the date of a finding, and a record cannot point to the file that replaces it.
- Only an explore's R file is a draft after `specstral new R`, until the explore's one commit. Every other R file is a record from its first commit; a `spike` that fixes its own answer writes a new R file too.
- `status` writes nothing. `handoff` writes only in `.specstral/.local/`, and the `.gitignore` entry when no `.gitignore` file ignores that folder, uncommitted. `review` writes only its report in `.specstral/.local/reviews/`, its temporary files in `.specstral/.local/tmp/`, the run clone of a yes outside the project, and in the root the objects of a PR fetch (`review-adhoc.md` `## Ad-hoc review`); a baseline (`--baseline`) also writes its run folder there, its handoff files in `.specstral/.local/handoff/`, and its backlog rows in `roadmap.md`, in one `docs` commit (`baseline-review.md`).
- The CLI writes only its own fields (`status`, `spec_hash`, `ac_test_commits`), creates unit files from templates, writes and removes `.specstral/.local/results/`, and turns a milestone row into its index row (`specstral new M-###`), with its open questions moved into `spec.md`.
- The writer applies the `Rule:` backlog rows for its files and removes them: `plan` for project files, `setup` for the `AGENTS.md` block.
- Apply the `Rule:` backlog rows for the files plan writes, then remove the rows. Why: plan is the writer of the project files.
