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

The root gate-2 list (`release-and-quick.md` `## release`) adds the client items, before any change in either repo, from the verb and the `gh` reads of `## GitHub`:

- The client merge (D-06): the client branch into the client default branch, through the client PR with a GitHub remote, else a local merge commit, pushed when the client has a remote. Its method: a merge commit when the client repo allows it, else its allowed method (squash, else rebase), with the note that the AC-test commit then stays only on the client branch and the root record keeps its SHA. The user can say no (`## Declined merge`).
- The client version (the version file, or `none`), the client changelog section as it will be written (or `none`), the client tag (or `none`), and the client GitHub release (or `none`), each with its source: the tag, file, or release that the detection found.
- For a quick, when the active initiative has a client branch: the merge of the client default branch into it (D-09).
- A unit with no client commit (no full-SHA line in `## Client commits` of its records): every client item is `none`, and the release is the root release, also when its client branch exists. A unit with recorded client commits and `client-branch: none` (the branch was deleted or renamed) stops before gate 2 with the branch name for the user (M-021 F-10).
- A stop before gate 2 (Why: no write has run yet): the verb's `tag:` line ends in ` exists` (another commit holds the next tag; the user picks the version, M-021 F-06); or, for a unit with a client commit (no client write runs for the others, M-021 F-32), the client working tree has changes (the `Workspace` line of `specstral status` is not `clean`; nothing is stashed, reset, or switched over them, as in `workspace-flow.md` `## The start`, M-021 F-07).

## Order

After the yes, the order of D-01 replaces the root order of `release-and-quick.md` `## release`:

1. Root step 1, then client step 1: with a client remote, `fetch` it, and merge its default branch into the client branch (`merge --no-edit <remote>/<default>`; without a remote, the local default branch), push the client branch, and wait for the client CI. Conflicts and red CI are asked as in the root. After the fetch, the verb runs again: a `tag`, `version-file`, `changelog`, or `version` fact that differs from gate 2 stops the release and shows the new facts for a new gate 2 (the client released since the last fetch, M-021 F-05).
2. The client release commit on the client branch, only when the client repo uses a version file or a changelog: the version file set to the next version, and the changelog section in the newest section's heading form and type groups. Its message: `chore: release <next tag, or the next version>`, no trailer, unless a client convention that setup adopted says otherwise (`workspace-flow.md` `## Commits`). Pushed with a remote, and the client CI waited for; red CI stops the release before any root write. A client release commit of an earlier run (that message, and only the version file and the changelog changed) anywhere in the client range (past the merge base with the client default branch) is reused, also under a later merge or fix commit, never made again (M-021 F-04).
3. The root release commit, which also writes the client release commit as a full-SHA line in `## Client commits` (the record of a quick, or the `report.md` of the initiative's last milestone) and the gate-2 client-merge answer as a `D-##` row of that record's `## Decisions`: `client merge after the root merge: <merge|squash|rebase>, tag <client tag>, github release` (`, no tag` when the client repo uses no tags; `, no github release` when it makes none) or `client merge declined`. Why: a resume reads the yes and the tag from the record, as it reads a live write.
4. The root push and the root merge.
5. The client merge (`## GitHub`, or the local merge), then the client tag, an annotated tag on the commit that the merge made (the PR's `mergeCommit` with a GitHub remote, never the tip of the default branch when other commits landed after it, M-021 F-03), pushed with a remote, and the client GitHub release; for a quick, the sync of D-09: `switch` the initiative's client branch, `merge --no-edit` the client default branch (conflicts asked as in the root), push it with a remote, and `switch` back to the client default branch.
6. The root deploy and the live writes with a yes.
7. The root tag, and the root steps after it.

Why: the root tag comes after every live action, and a push of the client default branch can deploy, so it is a live write that the gate-2 yes covers (D-01).

## GitHub

Each `gh` call takes `-R <owner>/<repo>`, and none runs in the client folder:

- Merge methods (D-06): `gh repo view -R <owner>/<repo> --json mergeCommitAllowed,squashMergeAllowed,rebaseMergeAllowed`, narrowed by the rules of the client default branch, `gh api repos/<owner>/<repo>/rules/branches/<branch>` (a `pull_request` rule's `allowed_merge_methods`, a `required_linear_history` rule, a `merge_queue` rule).
- The merge: `gh pr ready <branch>`, then `gh pr merge <branch> --merge|--squash|--rebase`; never `--admin`, and never `--auto` (D-07). Then `fetch` the remote and fast-forward the local client default branch (`switch` it, `merge --ff-only <remote>/<default>`).
- A merge that waits (D-07): on a merge-queue branch, `gh pr merge` enqueues the PR, and the release stops with "the client PR waits in the merge queue"; a missing review or check stops with its reason. No client tag and no root tag then.
- The client GitHub release (D-04), only when the client repo makes them: its latest tag has one (`gh release view <latest tag>`). `gh release create <tag> --verify-tag --title <tag> --notes-file <file>`, the changelog section as notes.

## Declined merge

A no to the client merge (D-03): the client release commit still goes on the client branch and its draft PR; the client default branch and the client tags are unchanged; the root release ends with its tag; and `roadmap.md` `## Manual actions` gets `- <ID>: Merge the client PR <owner>/<repo>#<n> into <default>, then tag it <tag>` (without a GitHub remote: the client branch, and without a tag: no tag part).

## Resume

A release that stopped after the root release commit is found by `status` rows 3 and 8 (`cli.md` `## CLI`), with no change to `status`. `release <ID>` reads the verb, the record's `D-##` row of the client merge, and with a GitHub remote the PR state (`gh pr view <branch> --json state,mergeCommit`), and shows and runs only the remaining client steps: the merge unless `merged: yes` or the PR is `MERGED`; the tag of the `D-##` row unless it is in the client repo (`rev-parse --verify refs/tags/<tag>` in the safe read form); the GitHub release only when the `D-##` row says `github release`, and unless `gh release view <tag>` finds it (M-021 F-12); the D-09 sync unless the client default branch is an ancestor of the initiative's client branch. A client release commit is never made twice: the record's `## Client commits` line names it. The version and the tag of a resume come from the record, never from the verb's next version: once the client tag is made, the verb reads it as the latest tag (D-13).

## Client text

The client release commit message, the client merge message (git's or GitHub's own, never rewritten), the client tag and its message, the client changelog section, and the client GitHub release hold no Specstral ID, `.specstral/` path, `Refs:` line, or the word Specstral (I-004 D-12). Every client write runs in the fixed form of `workspace-flow.md` `## Git in the client repo`.
