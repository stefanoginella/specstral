---
name: release
description: Release the active initiative: version, changelog, merge, and tag, after one confirmation. Usage: /specstral:release [I-###]
disable-model-invocation: true
---

# Release

## Goal

One released initiative: its branch merged into the default branch with a merge commit, a `CHANGELOG.md` section for the version, the `released` state, and a tag, after one confirmation by the user. The readers are the user, who confirms the gate-2 list, and the project's users, who read `CHANGELOG.md`.

Good looks like: one gate-2 list that shows every action and choice, so the user answers once; changelog entries written for users, grouped by type; every release change in one release commit on the initiative branch, so it reaches the default branch only through the merge. Failure modes to avoid: a file written or a state changed before the user's yes; a second question after the yes; a direct commit on the default branch.

## Read first

- `${CLAUDE_PLUGIN_ROOT}/references/start.md`, and run it with the ID. Without an ID, use the unit in the `Next:` line.
- `${CLAUDE_PLUGIN_ROOT}/references/close.md`
- The `## Summary` of the initiative `plan.md`, the `report.md` of each of its milestones (the `changelog:` list and `## Blockers`), `roadmap.md`, and `CHANGELOG.md` when it exists.
- Before you create `CHANGELOG.md`: `${CLAUDE_PLUGIN_ROOT}/templates/changelog.md`.

## Invariants

- Release only the active initiative, with all its milestones `done`. Why: a release ships whole initiatives, and the default branch stays releasable.
- Write nothing and change no state before the user's yes: no file, no commit, no merge, no tag. Why: gate 2 is the user's decision.
- The version (`version_scheme: semver`):
  - Current version: the latest `v*` tag; else the version in `version_files` (brownfield). With neither, the first release is 0.1.0, with no bump.
  - Bump, from the entries of all milestones: an entry with `**Breaking:**` → major; `Added`, `Changed`, `Deprecated`, or `Removed` → minor; only `Fixed` or `Security` → patch. An initiative bumps at least minor. Before 1.0, a major bump becomes a minor bump; going to 1.0 is the user's choice.
  - With `version_scheme: none`: no version and no tag; the changelog heading is the date.
  Why: the bump comes from the units, not from commit messages.
- The changelog: the entries of the milestones' `report.md` files, grouped by type in this order: Added, Changed, Deprecated, Removed, Fixed, Security, only types with entries. Merge duplicate entries; keep each entry one line, for users. The heading is `## [<version>] - <YYYY-MM-DD>`, above older releases. Link references only with a GitHub remote. Why: Keep a Changelog 2.0.0, the format the template names.
- Gate 2 is one question with one list:
  - the version, and the changelog section as it will be written;
  - the merge (the initiative branch into the default branch, through the PR with a GitHub remote, else a local merge commit), the push of the default branch and the tag (with a remote), the tag `v<version>`, the GitHub release (with a GitHub remote), and the deploy (when the project has a deploy script or a CI deploy);
  - each open blocker in the milestones' `## Blockers`: accept with a reason, a backlog row, or stop the release (the fix then comes as a new milestone through `/specstral:plan`; `release` changes no code);
  - each backlog row added before the previous release: keep, reject, or promote.
  Write "none" for an empty item. Show the list in your message before any release action, also when the prompt already holds a yes: a yes given before the user saw the list does not count. The user confirms once or edits the list; an edit is the decision, so run the edited list. Ask again only when an edit leaves an item unclear. Why: one confirmation keeps the user's attention for what matters.
- Without a yes (changes declined, "not yet", or no answer): nothing changes, and the summary says what is open. Why: the next `release` starts from the same state.
- After the yes, the order is a contract:
  1. With a remote: CI is green on the head of the initiative branch; when it is not, stop. On the initiative branch, merge the default branch in. Merge conflicts in living `.specstral/` files keep both facts as the current state; a code conflict is a question for the user.
  2. The release commit: `CHANGELOG.md` (from the template when it is new), the version in each file of `version_files` (when the config lists any), `roadmap.md` pruned (done rows leave; backlog rows follow the gate-2 choices; a backlog row from `specstral new B` for each blocker that became one; this release's learnings as `Rule:` backlog rows), each decided blocker recorded in its milestone's `report.md` as `${CLAUDE_PLUGIN_ROOT}/references/review.md` says (the line leaves `## Blockers`; the `## Findings` result becomes `accepted: <reason>` or `listed, B-###`), and `specstral set I-### released`. The message: `chore: release v<version>` (with `version_scheme: none`: `chore: release <YYYY-MM-DD>`), a body with the accepted blockers and their reasons, and the trailer `Refs: I-###`.
  3. With a remote: push the initiative branch and wait for CI.
  4. The merge into the default branch, with a merge commit, never a squash: with a GitHub remote, mark the PR ready and merge it with a merge commit, then update the local default branch; else `git switch <default branch>` and `git merge --no-ff <initiative branch>`.
  5. The annotated tag on the merge commit: `git tag -a v<version> -m "v<version>"`. With a remote: push the default branch and the tag.
  6. With a GitHub remote: the GitHub release, with the changelog section as notes. The deploy, when the project has one.
  Why: every release change reaches the default branch through the merge, and the AC-test-first commits stay in history.
- Never `--no-verify`, never force push. Why: the hooks and the history are the backstop.

## Output

`CHANGELOG.md` for example:

```markdown
# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/2.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-03-02

### Added

- `bookmarks add <url> [title]` saves a link.
- `bookmarks list` prints the saved links, newest first.
```

## Done when

- With the user's yes: the release commit is on the initiative branch, the initiative is `released`, the default branch has the merge commit, the tag `v<version>` points to it (with semver), and with a remote the default branch, the tag, and the GitHub release are pushed. The current branch is the default branch.
- Without a yes: no file, state, branch, or tag changed.
- The summary gives the version, what was merged and tagged, the decided blockers and backlog rows, and the next command from `specstral status`.

## Stop and ask when

- A milestone of the initiative is not `done`: give the user the next command from `specstral status`.
- The ID is a quick: this Specstral version releases only initiatives.
- A code merge conflict.
- CI is red after the release commit, or the PR merge fails: do not merge or tag. Show the failure and ask the user how to go on. Why: the initiative is already `released`, and this Specstral version has no path back.
- The user stops the release over a blocker.
