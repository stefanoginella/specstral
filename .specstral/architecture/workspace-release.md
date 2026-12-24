# Workspace release

`/specstral:release` in [workspace mode](workspace.md) (M-021, I-004 D-17): the root release of `release-and-quick.md` `## release`, plus the merge of the unit's client branch, and the client's version, changelog, tag, and GitHub release only when the client repo already uses them (I-004 D-12). A bare D-## is a decision of M-021. Without a `workspace:` key, no rule of this file applies (I-004 D-14). A [combined release](combined-release.md) (several quick IDs) in workspace mode: [workspace combined release](workspace-combined-release.md) (M-025). `<path>` is the workspace path without its trailing slash; the client branch, the client default branch, and the fixed write form are those of [workspace flow](workspace-flow.md).

## Verb

`specstral workspace release <ID>` (D-10): the client facts of one release unit, read-only, for gate 2 and a resume. `<ID>` is the `I-###` of an initiative or the `Q-###` of a quick; another ID is a usage error (exit 2). Two or more quick IDs: the set form of [workspace combined release](workspace-combined-release.md) `## Verb` (M-025 D-02).

- Refusals (exit 1, each with its rule and next action), in this order, the first one wins: a root folder that is no git repository (rule `setup`); no `workspace:` key (rule `workspace`, `Next: /specstral:release <ID>` runs the root release alone); a broken workspace (rule `workspace`, its problem, `Next: /specstral:setup`; no client read runs); the refused client items (rule `workspace-config`, the items of `workspace-flow.md` `## Git in the client repo`, one per line); an unknown client default branch (rule `workspace-default`); a unit that is not released or ready to release (rule `state`: a quick that is not `done` or `released`, an initiative with a milestone that is not `done` and is not `released`, with `Next: specstral status`).
- A quick that the working tree does not hold is read on its `q-###-` branch through git, as the set form reads it (M-025 F-23: a combined release whose drop leaves one quick runs this form from the root default branch).
- It runs no `gh`, no network command, and no client write; every client read runs in the safe read form of `workspace.md` `## Layout`, and files are read with `show <ref>:<file>`, never from the working tree, so a dirty tree changes no fact. The client refs, index, and config are unchanged after each run.
- The facts are read at the client default branch (its ref of `workspace-flow.md` `## Client branches`): the released state of the client repo. Why: the client release commit on the client branch changes the version and the changelog, so a fact read there would bump twice on a resume.
- Output, one `key: value` line per fact, in this order, `none` for a fact that the client repo does not use or does not hold:
  - `client-branch: <name>`: the unit's client branch (`feat/<initiative slug>` or `fix/<quick slug>`), `none` when the client repo has no branch of that name.
  - `default-branch: <bare name>`.
  - `remote: github <owner>/<repo> <remote name>`, `other <remote name>`, or `none`. The remote is `branch.<client branch>.remote` when it names a remote of the client repo, else `origin` when it exists; another value (a URL, `.`, or any text) is ignored, never refused, and never used as a word (M-021 F-31, D-19). The release takes `<remote>` only from this fact, the last word of `github` or `other`, and reads no `branch.<b>.remote` or `remote.<name>.url` value itself, never a raw config value (M-021 F-15, F-33, D-21). `github` when its URL is a github.com URL (`https`, `ssh://`, or `git@github.com:`), with the `<owner>/<repo>` cut of `workspace-flow.md` `## Push and draft PR`; the URL is never printed.
  - `merged: yes`, `no`, or `none` (no client branch): `yes` when the client branch is an ancestor of the client default branch. A squash or rebase merge of a client PR is not an ancestor: the PR state tells it (`## Resume`).
  - `tag: <latest> -> <next>`, with ` exists` when the next tag is in the client repo already.
  - `version-file: <file> <version>`.
  - `changelog: <file> <heading form> grouped|flat`, the heading form with `<version>` and `<date>` in place of the newest heading's version and `YYYY-MM-DD` date, and `<previous>` in place of the previous release's version where the heading also names it (a compare link of release-please or conventional-changelog); `grouped` when its newest section has `###` type groups. Filled, `<previous>` is the current version (M-021 F-11).
  - `version: <current> -> <next>`.

## Detection

The rules of D-08, at the client default branch:

- Tags: a tag counts when it points to a commit in the history of the client default branch and its name is an optional prefix (letters, digits, `-`, `_`, `/`, not starting with `-`) plus `X.Y.Z` and nothing after. The latest is the highest by semver; the next tag keeps its prefix (`app-v2.0.0` → `app-v2.1.0`).
- Changelog: a file at the client root named `CHANGELOG.md` in any case, outside code fences, with a version heading: the first `#` or `##` heading that holds an optional prefix plus `X.Y.Z` and no pre-release or build suffix after it, also inside `[…]`; a heading such as `## [2.0.0-rc.1]` is skipped, as a suffixed tag is (M-021 F-13). With no such heading, the changelog is `none`.
- Current version: the latest tag, else the newest changelog heading's version. With neither, `tag`, `version-file`, `changelog`, and `version` are all `none`: the client repo makes no versioned release.
- Version file: the first of `package.json`, `pyproject.toml`, `Cargo.toml`, `composer.json`, `pubspec.yaml`, `mix.exs`, `Chart.yaml`, `pom.xml`, `VERSION`, `version.txt` at the client root whose version equals the latest tag's or the newest changelog heading's version (D-08; a file that the client never bumps, or one ahead of both, is `none`). Each format by a small parser, no dependency: JSON `version`; TOML `version` of `[package]` or `[project]`; YAML top-level `version:`; `mix.exs` `version: "…"`; `pom.xml` the project's own `<version>`, never the one inside `<parent>`; `VERSION` and `version.txt` trimmed.
- Next version: the bump of `git.md` `## Versioning` from the unit's `changelog:` entries (the `report.md` of each milestone of an initiative, or the `Q-###.md`): a `**Breaking:**` entry major, `Added`, `Changed`, `Deprecated`, or `Removed` minor, else patch; an initiative bumps at least minor; before 1.0 a major bump is a minor bump. Why: one bump rule for the root and the client at gate 2.

## Gate 2

The root gate-2 list (`release-and-quick.md` `## release`) adds the client items, before any change in either repo, from the verb and the `gh` reads: the client merge (D-06; through the client PR with a GitHub remote, a merge commit when the client allows it, else its allowed method, which the user can decline, `## Declined merge`), the client version, changelog section, tag, and GitHub release, each with its source or `none`, and for a quick the sync of the active initiative's client branch (D-09). The items and the stops before gate 2: `plugin/references/release-workspace.md` `## Invariants` (M-036). The contracts:

- A unit with no client commit (no full-SHA line in `## Client commits` of its records) has every client item `none`, and the release is the root release. Why: a release with no client change writes nothing in the client repo.
- The release stops before gate 2 on a deleted or renamed client branch of a unit with client commits (M-021 F-10), a next client tag that exists already (M-021 F-06), or client changes in the working tree of a unit with a client commit (M-021 F-07, F-32; `workspace-flow.md` `## The start`). Why: no write has run yet.
- What a stopped release left in the client repo is such a stop too, for a unit with a client commit (M-046 D-05): an open merge, another open git operation (an undo can stop at a conflict, M-046 F-16), an uncommitted version file or changelog of the client release commit, or a commit made by hand that holds them. The stop names the commands for each case: cancel the merge, finish or cancel the other operation, put the files back, or undo the commit. The rule: `plugin/references/release-stopped.md` `## Client repo`. Why: no client write runs before the yes, and a commit by hand would put the client version in the branch two times.

## Order

After the yes, the order of D-01 replaces the root order of `release-and-quick.md` `## release`: `plugin/references/release-workspace.md` `## Order`. In short: root step 1 and the client update (a changed client fact after the fetch is a new gate 2, M-021 F-05); the client release commit, only when the client uses a version file or a changelog, reused and never made twice (M-021 F-04); the root release commit, which records the client release commit and the client-merge answer as a `D-##` row; the root merge; the client merge, tag (on the commit that the merge made, M-021 F-03), GitHub release, and quick sync (D-09); the root deploy and live writes; the root tag. Why: the root tag comes after every live action, a push of the client default branch can deploy, so it is a live write that the gate-2 yes covers (D-01), and a resume reads the yes and the tag from the record, as it reads a live write.

## GitHub

Each `gh` call takes `-R <owner>/<repo>`, and none runs in the client folder. The merge methods are read from the repo flags and the rules of the client default branch (D-06); the merge never uses `--admin` or `--auto`, and a merge that waits (a merge queue, a missing review or check) stops the release with no client tag and no root tag (D-07); the client GitHub release is made only when the client's latest tag has one (D-04). The commands: `plugin/references/release-workspace.md` `## Invariants`.

## Declined merge

A no to the client merge (D-03): the client release commit still goes on the client branch and its draft PR, the client default branch and tags are unchanged, the root release ends with its tag, and `roadmap.md` `## Manual actions` gets the client merge and tag for the user (`plugin/references/release-workspace.md` `## Declined merge`).

## Resume

A release that stopped after the root release commit is found by `status` rows 3 and 8 (`cli.md` `## CLI`), with no change to `status`. `release <ID>` runs only the remaining client steps (`plugin/references/release-workspace.md` `## Resume`; M-021 F-12). A client release commit is never made twice: the record's `## Client commits` line names it. The version and the tag of a resume come from the record, never from the verb's next version (D-13). Why: once the client tag is made, the verb reads it as the latest tag.

A release that stopped before the root release commit starts again with the stops of `## Gate 2`. The root release commit then writes one `## Client commits` line for each commit of the unit's client branch that is no merge and that no record of the unit names, also when the client's team merged that branch, and for no commit of the client default branch; so each merge of the client default branch into a unit's client branch, the quick sync included, makes a merge commit, never a fast-forward (M-046 D-06, F-07, F-49); it writes the lines with the file tools, never a shell command, as a subject can be a teammate's text (M-046 F-12). Why: the first run can stop before it saved a line, and a put-back of the record removes one. The cost: a commit that a teammate pushed to that branch gets a line too.

## Client text

No client text (the client release commit message, the client merge message, the client tag, the client changelog section, the client GitHub release) holds a Specstral ID, `.specstral/` path, `Refs:` line, or the word Specstral, and the merge message is git's or GitHub's own (I-004 D-12; the full list: `plugin/references/release-workspace.md` `## Invariants`). Why: the client's team reads them as its own work. Every client write runs in the fixed form of `workspace-flow.md` `## Git in the client repo`.
