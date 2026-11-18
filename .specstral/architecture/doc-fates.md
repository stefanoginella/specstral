# Doc fates

The brownfield doc fates of `setup` ([setup and plan](setup-and-plan.md) `## setup`): each old doc gets one owner or leaves.

After the facts are confirmed, setup lists each doc that it read, with a proposed fate, in one question. The docs: the Markdown and text docs and the design files of the repo, except the Specstral files, each `AGENTS.md` and `CLAUDE.md` (the line fixes of `setup-and-plan.md` `## setup` cover them), `CHANGELOG.md` (`## Release history` covers it), `LICENSE*`, and dependency folders. A history file or section gets the fates of `## Release history`. A doc that git does not track, or that has uncommitted changes, stays in this run and does not go into `kept_docs`; the question and the summary name it. Why: no commit holds its current text. Setup changes or deletes a doc only after the user's yes. Why: the docs belong to the user, and an old doc that disagrees with `.specstral/` is a contradiction (`principles.md` `## Artifacts and context`).

- User doc (README, guides): stays; build keeps it true (`define-build-uat.md` `## build`).
- Research with lasting value: becomes an `R-###` file, whose sources name the old doc (`git show <commit>:<path>`); the old doc is deleted.
- Facts that are still true: go into the `.specstral/` files (an area file for a long topic, `project-files.md` `## File jobs`); the old doc is deleted.
- Record (an old plan or log): stays with the top line `Record of <date>. Not current.` (the date of its last commit), or is deleted.
- Design files: stay as the input of the first design milestone (`milestone-types.md`); a backlog row names them.
- No fate keeps a second copy of a fact. An ID in an old doc that has the form of a Specstral ID (`M-###`) does not go into `.specstral/`. Why: `check` reads it as a reference.
- When each doc stays as it is (user docs, design files), no agent-file line is listed, and no release history needs a fate, setup asks nothing; the summary lists the docs.
- The setup commit body lists each deleted doc with `git show <commit>:<path>` (the last commit that holds it). Links to a deleted doc in the other files (also `CLAUDE.md` and `AGENTS.md` outside the managed block) are removed or point to its `R-###` file, in the same commit; the fate question names each one. Why: a user doc must not link to a missing file.
- `kept_docs` in `config.yaml` lists each committed doc that stays. A rerun asks only about the docs that are not in it, and removes the paths that no longer exist. Why: a rerun repairs; it does not ask again about a doc the user kept.

## Release history

The old release history of a brownfield project gets one home: `CHANGELOG.md`. Why: a reader finds each version in one place, and `release` adds its sections above the old ones.

- Setup finds the history by content, in each doc that the doc fates read and in `CHANGELOG.md`. A file with version headings or release entries is a history file, with any name or format. A section with them in another doc (for example `## Changelog` in `README.md`) is a history section. Setup also reads the old release notes, read only: the messages of the annotated `v*` tags, and the GitHub release bodies through `gh` with a GitHub remote. A tag message that only repeats the tag name is not a note.
- A history file or section gets the fates below, not the doc fates, in the same batch-2 question.
- No question and no change: history in Keep a Changelog format (each version heading is `## [<version>] - <date>`), a history file in `kept_docs`, and a history file that git does not track or that has uncommitted changes. The summary names the untracked or dirty file with its reason.
- A history file: convert (proposed, for history that is not in Keep a Changelog format), rename, or keep.
  - Convert: `CHANGELOG.md` gets one heading `## [<version>] - <date>` for each old version, and the text under each old heading stays word for word. The date: from the old heading, else of the `v<version>` tag, else of the first commit that holds the heading. The old file is deleted (unless it is `CHANGELOG.md`), with its `git show <commit>:<path>` line in the setup commit body.
  - Rename: the file becomes `CHANGELOG.md`, with its text unchanged.
  - Keep: the file stays unchanged and goes into `kept_docs`. A file with another name gets a new `CHANGELOG.md` with the baseline line, which links to it. Why: a reader of `CHANGELOG.md` finds the old history in one click, and a rerun does not ask again.
- A history section: move (proposed): converted into `CHANGELOG.md` as above and removed from its doc, with the doc's `git show <commit>:<path>` line in the setup commit body; or keep: the doc stays unchanged.
- No history file or section, and the project has a version above 0.0.0 or `v*` tags: `CHANGELOG.md` gets the baseline line. With notes to import (tag messages or GitHub release bodies), batch 2 proposes the baseline line, and the import is the other choice: one section `## [<version>] - <date>` per old version (the date of its tag or release), with its notes word for word. Why: GitHub release notes are often generated PR lists, and GitHub keeps them already. With no notes, setup writes the baseline line with no question, and the summary names it. Why: no user text changes, and a question with one real choice costs attention.
- The baseline line names the current version and where the older notes are: the kept history file, else the GitHub releases page with a GitHub remote, else the git tags when they exist; with none of these, only the version. For example: `Releases up to 1.4.0 are not in this file. Their notes: the git tags (git tag -n).`, or with a kept file, a Markdown link to it in place of the tags. It is the last line of the file, below each version section.
- Setup writes `CHANGELOG.md` from the changelog template (the preamble, and the link references with a GitHub remote), in the setup commit, only after the yes (the baseline line with no notes needs no yes). "Keep every doc as it is" keeps each history file and section, and writes the baseline line when the project has a version above 0.0.0 or `v*` tags.
