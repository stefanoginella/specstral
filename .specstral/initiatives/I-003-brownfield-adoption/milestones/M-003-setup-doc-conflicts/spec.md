---
id: M-003
title: setup doc conflicts
type: feature
rigor: lean
uat: yes
status: building
spec_hash: 6dbf3894af1873f881bea72a7438c7090aea2b79d8fce8b9266b4b9975054bc6
ac_test_commits:
  - 7731ca03576dfe11c7ee10ab893c0b010c4edb04 8dfa8a659340
  - 50270a31889c0fed52a34ec26f3f0d07952955cc 6dbf3894af18
---

## Goal

A project often has rules in `AGENTS.md` and `CLAUDE.md` before Specstral comes. After `setup`, the same rule can live there and in `.specstral/` (a copy), or the two can say different things (a conflict). This repo's own setup left about 10 copies and 3 conflicts (B-023). Copies drift apart, and an agent that reads two different rules picks one by chance. This milestone makes each `setup` run find these lines and offer a fix, so each rule has one home. It also explains the `agents:` roles in `config.yaml`, so a user knows what a value changes (B-024). It is for each user who adopts Specstral in a project that has these files, and for each user who runs setup again.

## Scope

- Each setup run (greenfield or brownfield, first run or rerun) checks these files: `AGENTS.md` outside the managed block, `CLAUDE.md`, `.claude/CLAUDE.md`, and each `AGENTS.md` or `CLAUDE.md` in a subfolder (D-01, D-04). Dependency folders stay out, as in the doc fates. The `@AGENTS.md` line of `CLAUDE.md` is Specstral's own line and is not checked.
- It compares each line with the managed block and the current-state `.specstral/` files: `config.yaml`, `constitution.md`, `architecture.md` and its area files, `testing.md`, `glossary.md`, `vision.md`, and `design.md` (D-08).
- A line that repeats a rule gets the fix "delete". A line that contradicts a rule gets a choice: delete, move, or keep (D-02). Move means: the line's text replaces the conflicting fact in its `.specstral/` file, and the line is deleted. Setup offers move only into a file that it writes (`plugin/references/writers.md`). So a conflict with the managed block or with `design.md` offers only delete or keep.
- These lines go into the batch-2 question of setup, next to the doc fates, with the same options: "Apply the proposed fixes" (recommended) and "Keep every line as it is". The user changes one fix through "Other". Setup asks batch 2 also when no doc needs a fate but a line is listed. When nothing needs a fate or a fix, setup asks no batch 2.
- Setup changes a line only after the user's yes. The changes go into the setup commit.
- A line that the user keeps is listed again on each later rerun (D-03).
- A file that git does not track, that git ignores, or that has uncommitted changes is not checked or changed. The summary names it with the reason (D-05).
- A line that holds a rule with no home in `.specstral/` (no copy, no conflict) is not listed (D-06).
- The `config.yaml` template names, in comments, the agents of each role (`lean`, `strict`, `strict_deep`, `mechanical`) and the allowed efforts (`low`, `medium`, `high`, `xhigh`, `max`). A rerun writes these comments into an existing `config.yaml` and keeps each value (D-07).
- `architecture/setup-and-plan.md` `## setup` and `architecture/project-files.md` `## config.yaml` describe the check and the comments.

## Out of scope

- Other docs than `AGENTS.md` and `CLAUDE.md`: the doc fates cover them.
- Rules in nested repos that the root repo ignores (for example the deliverables repo of the R-001 workspace mode): a backlog row, for the work that builds workspace mode.
- Files that `CLAUDE.md` imports with `@<path>`, other than `AGENTS.md`: they are docs, and the doc fates cover them.
- A size or cleanliness check of `AGENTS.md`.

## Acceptance criteria

- AC-01: The setup batch-2 question lists each line of the checked files that repeats a rule of the managed block or of a current-state `.specstral/` file, with the fix "delete" and the file that holds the rule, and lists no other line, when setup runs (greenfield or brownfield, first run or rerun, also after the user kept that line in an earlier run).
- AC-02: The setup batch-2 question lists each line of the checked files that contradicts a `.specstral/` file with the choices delete, move into that file, or keep, and offers only delete or keep when the line contradicts the managed block, when setup runs.
- AC-03: After the user answers "Apply the proposed fixes", the setup commit removes each listed line, and holds each moved text in its `.specstral/` file; after "Keep every line as it is", the checked files are unchanged outside the managed block, when setup listed lines.
- AC-04: The checked files that git does not track, that git ignores, or that have uncommitted changes are unchanged, and the setup summary names each one with its reason, when one of them has a copied or conflicting line.
- AC-05: `config.yaml` has a comment for each agent role that names its agents, and a comment that names the allowed efforts, and each value that the file had before is unchanged, when setup writes it (first run, or a rerun on a file without these comments).

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Every setup run checks the lines: greenfield and brownfield, first run and rerun | The user's pick: a greenfield folder can also have an `AGENTS.md` from a template, and the copy risk is the same | Brownfield runs only (the B-023 row) |
| D-02 | The fixes: delete; move (the line's text replaces the conflicting fact in the `.specstral/` file that holds it, then the line is deleted); keep. Move only into a file that setup writes, so a conflict with the managed block offers only delete or keep | The user's pick: a fact goes to the file that owns it; setup rewrites the block on each run | Move to `constitution.md` only (the B-023 row) |
| D-03 | A kept line is listed again on each rerun; no new config key | The user's pick: a kept conflict is still a contradiction, and a new key changes a stored format | A `config.yaml` key that records the kept lines |
| D-04 | The check reads `AGENTS.md` and `CLAUDE.md` at the root, `.claude/CLAUDE.md`, and each `AGENTS.md` or `CLAUDE.md` in a subfolder | The user's pick: copies also hide in nested files | The root files only |
| D-05 | A checked file that git does not track or ignores, or that has uncommitted changes, is skipped and named in the summary | The user's pick, the rule of the doc fates (`architecture/setup-and-plan.md` `## setup`): no commit holds its current text | Check it too, and lose a deleted line for good |
| D-06 | A line with a rule that has no home in `.specstral/` is not listed | The user's pick: one home means no drift; the first setup already moves the facts it takes from these files, and then the copy check removes the line; session rules belong in `AGENTS.md`; by D-03 each kept line would come back on each rerun | List it with move or keep (first run only, or each run) |
| D-07 | A rerun writes the role and effort comments into an existing `config.yaml` and keeps each value | The user's pick: setup is the only writer of `config.yaml`, and the comments help each user | Only a new `config.yaml` gets the comments |
| D-08 | A line is compared with the managed block and the current-state `.specstral/` files, not with specs, plans, reports, or R files | The user's pick: those are records, and a rule has its home in a current-state file (`architecture/project-files.md` `## File jobs`) | Every `.specstral/` file |

## Amendments

- D-12: The AC-05 rerun test starts from a `config.yaml` with one value that differs from the template, so it fails when setup resets the file to the template (F-02).
