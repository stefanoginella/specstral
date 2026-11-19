---
id: M-004
title: brownfield changelog
type: feature
rigor: lean
uat: yes
status: building
spec_hash: 79599571fe6b7467b0d0324030d0f0f37cb33594867abc3cb9b539a5cb4585ee
ac_test_commits:
  - 59771318b488d258a571855663b503c112d6924d 4560bb5f535b
  - 452d4a38c5de0e60ae82420bfbd4f6022702b782 f409a1564f00
  - a4b72cfd9881c00546eb2e297acb183093627d26 cada99c34c9d
  - 756e7433f9a1acbd5c8a0e1bb3b43d9abaae1b95 f8f882455e3d
  - 11410bd5c628ded616707efde27865e4591cf856 79599571fe6b
---

## Goal

Most users start Specstral in a project that already has releases. Today brownfield `setup` skips `CHANGELOG.md`, and only `release` writes it, so the project's old release history (a changelog in another format or under another name, tag messages, GitHub release notes) has no fate, and the first Specstral release starts a changelog as if nothing came before (B-017). This milestone makes brownfield `setup` find that history and, after the user's yes, give it one home in `CHANGELOG.md`, so each user who adopts Specstral keeps their release history and their readers find it.

## Scope

- Brownfield setup (first run and rerun) finds the release history by content (D-02): each doc that the doc fates read, plus `CHANGELOG.md`, and a release-history section of another doc (for example a `## Changelog` section of `README.md`). A file or section with version headings or release entries is history, with any name or format. Setup also reads the old release notes, read only: the messages of the annotated tags, and the GitHub release bodies through `gh` with a GitHub remote.
- The fates of a history file, in the batch-2 question next to the doc fates:
  - Convert: `CHANGELOG.md` gets one Keep a Changelog heading `## [<version>] - <date>` for each old version, and the text under each heading stays word for word (D-03); the old file is deleted, with its `git show <commit>:<path>` pointer in the commit body.
  - Rename: the file becomes `CHANGELOG.md`, with its text unchanged, and `CHANGELOG.md` goes into `kept_docs` (D-16).
  - Keep: the file stays unchanged and goes into `kept_docs`; a file with another name gets a new `CHANGELOG.md` with the baseline line, which links to it (D-06).
  - Setup proposes convert for history that is not in Keep a Changelog format (D-05). A history section of another doc gets move (converted into `CHANGELOG.md`, and removed from the doc) or keep, and setup proposes move (D-07).
- No history file or section, and the project has a version or `v*` tags: `CHANGELOG.md` gets a baseline line: the current version, and where the older notes are (the GitHub releases page with a GitHub remote, else the git tags). With tag messages or GitHub release bodies to import, batch 2 proposes the baseline line, with the import as the other choice (D-04); the import writes one section per old version from those notes, in the headings-only form of D-03. With no notes to import, setup writes the baseline line without a question and names it in the summary (D-08).
- Setup writes `CHANGELOG.md` in the setup commit, only after the yes (D-01), from the changelog template (preamble, link references); `release` then adds its sections above the old ones, as today.
- Nothing is asked or changed for history in Keep a Changelog format, for a history file in `kept_docs` (a rerun), and for a history file that git does not track or that has uncommitted changes (the summary names it with the reason, as in the doc fates).
- The spec first: `architecture/setup-and-plan.md` `## setup`, `architecture/doc-fates.md`, `architecture/git.md` `## Changelog`, and the writer table of `architecture/project-files.md` `## Writers` (setup writes `CHANGELOG.md` once, in brownfield); then `plugin/references/writers.md` and the setup skill and its references.

## Out of scope

- A change to the `release` changelog format or to the `release` command.
- Sorting old entries into the Keep a Changelog types (Added, Changed, …): convert keeps the text (D-03).
- Release history outside the repo files and the tags (a wiki, a website, a non-text file).
- Greenfield setup: a new project has no history.

## Acceptance criteria

- AC-01: The setup batch-2 question lists each release-history file and each release-history section of another doc, with its proposed fate (convert for a file, move for a section) and its other choices (keep, rename, convert for a file; keep for a section), when brownfield setup finds release history that is not in Keep a Changelog format (any name or format, also `CHANGELOG.md`).
- AC-02: After the yes to convert (or move), the setup commit holds `CHANGELOG.md` with a heading `## [<version>] - <date>` for each old version and the old text under it unchanged, the old file deleted (or the section removed from its doc), and a `git show <commit>:<path>` line in the commit body, when setup listed that history.
- AC-03: After the yes to rename, the setup commit holds the history file as `CHANGELOG.md` with its text unchanged, the old path gone, and `CHANGELOG.md` in `kept_docs`, when the file had another name.
- AC-04: After keep (also "Keep every doc as it is"), each history file and doc is unchanged, `kept_docs` lists each kept file, and a kept file with another name is linked from the baseline line of a new `CHANGELOG.md`, when setup listed that history.
- AC-05: The setup commit holds `CHANGELOG.md` with a baseline line that names the current version and where the older notes are (the GitHub releases page with a GitHub remote, else the git tags), when the project has a version above 0.0.0 or `v*` tags and no release history (with no GitHub remote and no tags, the line names only the version); with tag messages or GitHub release bodies, batch 2 first offers this line (proposed) or the import.
- AC-06: After the yes to the import, the setup commit holds `CHANGELOG.md` with one `## [<version>] - <date>` section per old version, with the text of its tag message or GitHub release body, when setup offered the import.
- AC-07: Setup asks nothing about release history and changes no history file, when the history is in Keep a Changelog format, when the history file is in `kept_docs`, or when git does not track the file or it has uncommitted changes (the summary names such a file with its reason).

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Setup writes `CHANGELOG.md` in the setup commit, after the batch-2 yes (brownfield only); the writer table adds setup next to release | The user's pick: setup already asks the doc fates in batch 2, the user sees the result at once, and release needs no change | Release writes it at the first release, from a new `config.yaml` key (a stored-format change) |
| D-02 | Setup finds the history by content: each doc that the doc fates read, plus `CHANGELOG.md`; a file with version headings or release entries is history, with any name or format | The user's pick: B-017 says "any name or format", and setup already reads each doc | A name list (`CHANGELOG*`, `HISTORY*`, `NEWS*`, `CHANGES*`, `RELEASES*`), root only |
| D-03 | Convert writes a Keep a Changelog heading `## [<version>] - <date>` for each old version and keeps the text under it word for word; the old file is deleted, with its `git show` pointer in the commit body | The user's pick: no word of the history changes, and readers and release need only the headings to find a version | Full Keep a Changelog with the entries sorted into types; no convert |
| D-04 | No history file, but tag messages or GitHub release bodies: batch 2 proposes the baseline line; the import is the other choice | The user's pick: GitHub release notes are often auto-generated PR lists, and GitHub keeps them already | Propose the import |
| D-05 | Setup proposes convert for history that is not in Keep a Changelog format | The user's pick: new and old sections then look the same, and a reader finds each version by one heading form | Propose keep (for `CHANGELOG.md`) or rename (another name): the file mixes two formats after the first release |
| D-06 | Keep for a file with another name: setup writes `CHANGELOG.md` with the baseline line, which links to the kept file, and the file goes into `kept_docs` | The user's pick: a reader of `CHANGELOG.md` finds the old history in one click, and a rerun does not ask again | No `CHANGELOG.md` now: two history files that do not know each other |
| D-07 | A release-history section of another doc gets move (into `CHANGELOG.md`, converted, and removed from the doc) or keep; setup proposes move | The user's pick: one home for the history, as the fact fate of the doc fates | Only whole files count: the history lives in two places after the first release |
| D-08 | With a version or tags, no history, and no notes to import, setup writes the baseline line without a question and names it in the summary | Recommended, not asked: no user text changes, and a question with one real choice costs attention; setup writes its other new files (`AGENTS.md`, `CLAUDE.md`) the same way | Ask in batch 2 in every such project |

## Amendments

- D-12: The AC test `changelog-names-tags` of `evals/setup-changelog-baseline` checks the version and the tags on one line (`1\.4\.0[^\n]*\b[Tt]ags?\b`), in place of `(?i)\btags?\b`, which JavaScript regex refuses (F-13, F-12). The user's yes at gate 3.
- D-13: AC-05: no baseline line at version 0.0.0 with no `v*` tags (an npm placeholder, no release), and with no GitHub remote and no tags the line names only the version (report D-09, D-10; F-05, F-06). The user's yes at gate 3.
- D-14: The `llm` grader `no-history-question` of the baseline, kac, and unchanged cases accepts a found-fact line in a question that asks to confirm the facts, and fails only on a question that offers a choice about the history; the keep case answers its NEWS.md rule only in batch 2. The user's yes at gate 3, after 3 judge false fails in the final smoke run.
- D-15: The `llm` grader `no-history-question` of setup-changelog-baseline ignores the version-scheme question, whose `none` option names dated changelog headings and offers no choice about the history. The user's yes at gate 3 in `uat`, after 3 judge false fails at a4b72cf.
- D-16: AC-03: rename also puts `CHANGELOG.md` in `kept_docs`, so a setup rerun does not propose to convert the renamed file again. The user's yes at gate 3 in `uat`, after the manual rename check.
