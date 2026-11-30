---
name: release
description: Release the active initiative or one done quick: version, changelog, merge, and tag, after one confirmation. Usage: /specstral:release [I-### | Q-###]
disable-model-invocation: true
---

# Release

## Goal

One released unit: its branch merged into the default branch with a merge commit, a `CHANGELOG.md` section for the version, the `released` state, and a tag, after one confirmation by the user. The unit is the active initiative (all milestones `done`) or one `done` quick; a hotfix is a quick and its release. The readers are the user, who confirms the gate-2 list, and the project's users, who read `CHANGELOG.md`.

Good looks like: one gate-2 list that shows every action and choice, so the user answers once; changelog entries written for users, grouped by type; every release change in one release commit on the unit branch, so it reaches the default branch only through the merge. Failure modes to avoid: a file written or a state changed before the user's yes; a second question after the yes; a direct commit on the default branch; a rewritten merge message or a moved tag.

## Read first

- `${CLAUDE_PLUGIN_ROOT}/references/start.md`, and run it with the ID. Without an ID, use the unit in the `Next:` line.
- `${CLAUDE_PLUGIN_ROOT}/references/close.md`
- The record of the unit: for an initiative, the `## Summary` of its `plan.md` and the `report.md` of each milestone; for a quick, its `Q-###.md`. Read the `changelog:` list, `## Blockers`, and `## Findings`. Also `roadmap.md`, and `CHANGELOG.md` when it exists.
- Before you create `CHANGELOG.md`: `${CLAUDE_PLUGIN_ROOT}/templates/changelog.md`.
- With a `workspace:` key in `.specstral/config.yaml`: `${CLAUDE_PLUGIN_ROOT}/references/release-workspace.md`, for the client steps.

## Invariants

- Release only the active initiative with all its milestones `done`, or one `done` quick. Why: a release ships whole units, and the default branch stays releasable.
- Write nothing and change no state before the user's yes: no file, no commit, no merge, no tag. Why: gate 2 is the user's decision.
- The version (`version_scheme: semver`):
  - Current version: the latest `v*` tag; else the version in `version_files` (brownfield). With neither, the first release is 0.1.0, with no bump.
  - Bump, from the unit's entries: an entry with `**Breaking:**` → major; `Added`, `Changed`, `Deprecated`, or `Removed` → minor; only `Fixed` or `Security` → patch. An initiative bumps at least minor. A quick bumps patch or minor; a breaking entry in a quick is a stop-and-ask. Before 1.0, a major bump becomes a minor bump; going to 1.0 is the user's choice.
  - With `version_scheme: none`: no version and no tag; the changelog heading is the date.
  Why: the bump comes from the units, not from commit messages.
- The changelog: the unit's entries (the milestones' `report.md` files, or the `Q-###.md`), grouped by type in this order: Added, Changed, Deprecated, Removed, Fixed, Security, only types with entries. Merge duplicate entries; keep each entry one line, for users. The heading is `## [<version>] - <YYYY-MM-DD>`, above older releases. Link references only with a GitHub remote. Why: Keep a Changelog 2.0.0, the format the template names.
- Gate 2 is one question with one list:
  - the version, and the changelog section as it will be written;
  - the merge (the unit branch into the default branch, through the PR with a GitHub remote, else a local merge commit), the push of the default branch and the tag (with a remote), the tag `v<version>`, the GitHub release (with a GitHub remote), and the deploy (when the project has a deploy script or a CI deploy);
  - for a quick, when an initiative is active (an unmerged `i-###-` branch in the `specstral status` output): the merge of the default branch into the initiative branch, and its push with a remote;
  - each open blocker in the unit's `## Blockers`: accept with a reason, a backlog row, or stop the release (the fix then comes as a new milestone through `/specstral:plan`). Offer only these three: `release` changes no code, and a quick never fixes unreleased work. A decided `- Agent:` blocker becomes a `D-##` row in the record's `## Decisions`;
  - each open `- Gate 3: live write: <command>` blocker instead, also a deploy that the unit asks for (when its command is the project's deploy above, list it once, as this item): yes or no, with its exact command; the blocker leaves `## Blockers` in the release commit either way. Why: a unit with `uat: no` and a quick have no `uat` to ask it in, and a resumed release reads the yes from its row (a table row has no line cap):
    - Yes: the write runs once, after the merge, with the deploy (step 5), and is a `D-##` row in the record's `## Decisions`: `live write after the merge: \`<command>\``.
    - No: `- <ID>: Run \`<command>\` (declined live write)` in `roadmap.md` `## Manual actions`, in the release commit;
  - each backlog row added before the previous release: keep, reject, or promote;
  - workspace mode: the client items.
  Write "none" for an empty item. Show the list before any release action, also when the prompt already holds a yes: a yes given before the user saw the list does not count. The user confirms once or edits the list; an edit is the decision, so run the edited list. Ask again only when an edit leaves an item unclear. Why: one confirmation keeps the user's attention for what matters.
- Without a yes (changes declined, "not yet", or no answer): nothing changes, and the summary says what is open. Why: the next `release` starts from the same state.
- After the yes, the order is a contract:
  1. On the unit branch, `git merge --no-edit <default branch>`. Merge conflicts in living `.specstral/` files keep both facts as the current state; a code conflict is a question for the user. With a remote: push, and wait for CI on that head. Red CI there is a conflict of the two branches, asked like a code conflict: show the failure and ask how to fix it. The fix is a normal commit on the unit branch: the real checks (tests, lint, type check, build) green, push, CI green; then go on. A fix that changes an AC test, an AC, or the scope stops the release: nothing is released, and the fix comes as a new milestone through `/specstral:plan`, or a quick. Why: the unit is `done`, the CLI has no transition back to `building`, and an AC-test change needs gate 3. Workspace: then client step 1 and the client release commit.
  2. The release commit: `CHANGELOG.md` (from the template when it is new), the version in each file of `version_files` (when the config lists any), `roadmap.md` pruned (done rows leave; backlog rows follow the gate-2 choices; a backlog row from `specstral new B` for each blocker that became one; a manual action for each declined live write; this release's learnings as `Rule:` backlog rows), each decided blocker recorded in the unit's record as `${CLAUDE_PLUGIN_ROOT}/references/review.md` says (the line leaves `## Blockers`; the `## Findings` result becomes `accepted: <reason>` or `listed, B-###`), and `specstral set <ID> released`. The message: `chore: release v<version>` (with `version_scheme: none`: `chore: release <YYYY-MM-DD>`), a body with the accepted blockers and their reasons, and the trailer `Refs: <ID>`. Workspace: it records the client release commit and client-merge answer.
  3. With a remote: push the unit branch and wait for CI.
  4. The merge into the default branch, with a merge commit, never a squash: with a GitHub remote, mark the PR ready and merge it with a merge commit, then update the local default branch; else `git switch <default branch>` and `git merge --no-ff --no-edit <unit branch>`. Workspace: then the step 5 push, the client merge, tag, GitHub release, and quick sync.
  5. With a remote: push the default branch (a PR merge already did). The deploy, when the project has one, and each live write that the user said yes to, each run once.
  6. The annotated tag on the merge commit: `git tag -a v<version> -m "v<version>"`; with a remote, push the tag. With a GitHub remote: the GitHub release, with the changelog section as notes. Why: the tag comes after every live action, so a release commit without its tag is a release to resume.
  7. A quick, when an initiative is active: `git switch <initiative branch>`, `git merge --no-edit <default branch>` (conflicts as in step 1), push it with a remote, and `git switch <default branch>`. Why: fewer conflicts at the initiative's own release.
  Why: every release change reaches the default branch through the merge, the AC-test-first commits stay in history, and a red merge result in step 1 leaves nothing released.
- Keep the merge message that git or GitHub writes. Never move, delete, or recreate a tag. Why: the commit-msg hook accepts git's messages, and a published tag is history.
- A release to resume: the unit is `released`, and its branch is the current, unmerged branch; or the default branch has its release commit and no tag `v<version>` (`specstral status` names both; with `version_scheme: none`, only `/specstral:release <ID>`). Show the steps that are still to do (from step 3; skip what is done, for example a PR that is already merged; the live writes are the `live write after the merge` rows of the record, each marked `may have run already`, because a resume cannot see whether one ran) as the gate-2 list (workspace: the client steps too), ask once, and go on from there. Why: the CLI has no transition back from `released`.
- A live write (a `Gate 3: live write:` command, or the deploy) runs only after the user's yes to its own gate-2 item, and only once. Why: a live write can be hard to undo, and it reaches real people.
- Never `--no-verify`, never force push. Why: the hooks and the history are the backstop.

## Output

`CHANGELOG.md` for example:

```markdown
# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/2.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.1] - 2026-03-09

### Fixed

- `bookmarks list` no longer crashes on an empty data file.

## [0.1.0] - 2026-03-02

### Added

- `bookmarks add <url> [title]` saves a link.
- `bookmarks list` prints the saved links, newest first.
```

## Done when

- With the user's yes: the release commit is on the unit branch, the unit is `released`, the default branch has the merge commit, the tag `v<version>` points to it (with semver), and with a remote the default branch, the tag, and the GitHub release are pushed. After a quick, the active initiative branch has the default branch merged in. The current branch is the default branch.
- Without a yes: no file, state, branch, or tag changed.
- The summary gives the outcome first (the version, or what is open), then one line per merge and tag, decided blocker, backlog row, and live write that ran or became a manual action, without the record's text again, and the next command from `specstral status`.

## Stop and ask when

- A milestone of the initiative is not `done`, or the quick is not `done`: give the user the next command from `specstral status`.
- A quick has a `**Breaking:**` entry: a breaking change needs an initiative.
- A code merge conflict.
- CI is red on the merged head before the release commit (step 1): nothing is released. Show the failure, and ask the user how to fix it; after the fix, go on.
- CI is red, or the PR merge fails, after the release commit: do not merge or tag. Show the failure; the unit stays `released` on its branch, and after the fix `/specstral:release <ID>` resumes.
- The deploy or a live write fails after the merge, or the host refuses it after the user's yes (for example a permission mode): do not tag, and ask no second question. Show the failure, or the exact command with the reason `the host blocked it after the user's yes`; after the fix, or after the user runs or allows the command, `/specstral:release <ID>` resumes from step 5. Why: the missing tag is the record of the open step, because no commit may go to the default branch after the merge.
- The user stops the release over a blocker.
