---
name: release
description: Release the active initiative or done quicks: version, changelog, merge, and tag, after one confirmation. Usage: /specstral:release [I-### | Q-### …]
disable-model-invocation: true
---

# Release

## Goal

One released unit: its branch merged into the default branch with a merge commit, a `CHANGELOG.md` section for the version, the `released` state, and a tag, after one confirmation by the user. The unit is the active initiative, one `done` quick, or two or more `done` quicks together (`release-combined.md`); a hotfix is a quick and its release. The readers are the user, who confirms the gate-2 list, and the project's users, who read `CHANGELOG.md`.

Good looks like: one gate-2 list that shows every action and choice, so the user answers once; a short changelog for users; every release change in one release commit on the unit branch, so it reaches the default branch only through the merge. Failure modes to avoid: a file written or a state changed before the user's yes; a second question after the yes; a direct commit on the default branch; a rewritten merge message or a moved tag.

## Read first

- `${CLAUDE_PLUGIN_ROOT}/references/start.md`, run with the ID (several IDs: none). Without an ID, use the unit in the `Next:` line.
- Two or more IDs, or a `Next:` line with several: `${CLAUDE_PLUGIN_ROOT}/references/release-combined.md`, first.
- `${CLAUDE_PLUGIN_ROOT}/references/close.md`
- The record of the unit: for an initiative, the `## Summary` of its `plan.md` and the `report.md` of each milestone; for a quick, its `Q-###.md`. Read the `changelog:` list, `## Blockers`, and `## Findings`. Also `roadmap.md`, and `CHANGELOG.md` when it exists.
- Before you create `CHANGELOG.md`: `${CLAUDE_PLUGIN_ROOT}/templates/changelog.md`.
- With a `workspace:` key in `.specstral/config.yaml`: `${CLAUDE_PLUGIN_ROOT}/references/release-workspace.md`.
- After the user's yes, before the first release action, and on a resume before its gate-2 list: `${CLAUDE_PLUGIN_ROOT}/references/release-order.md`, the order and the CI wait.

## Invariants

- Release only the active initiative with all its milestones `done`, or `done` quicks. Why: a release ships whole units, and the default branch stays releasable.
- Write nothing and change no state before the user's yes: no file, no commit, no merge, no tag. Why: gate 2 is the user's decision.
- The version (`version_scheme: semver`):
  - Current version: the latest `v*` tag; else the version in `version_files` (brownfield). With neither, the first release is 0.1.0, with no bump.
  - Bump, from the unit's entries: an entry with `**Breaking:**` → major; `Added`, `Changed`, `Deprecated`, or `Removed` → minor; only `Fixed` or `Security` → patch. An initiative bumps at least minor. A quick bumps patch or minor. Before 1.0, a major bump becomes a minor bump; going to 1.0 is the user's choice.
  - With `version_scheme: none`: no version and no tag; the changelog heading is the date.
  Why: the bump comes from the units, not from commit messages.
- The changelog: the unit's entries, grouped by type in this order: Added, Changed, Deprecated, Removed, Fixed, Security, only types with entries, under the heading `## [<version>] - <YYYY-MM-DD>`, above older releases. Link references only with a GitHub remote. Why: Keep a Changelog 2.0.0, the template's format.
- The section opens with a summary of what the version brings users, from the `plan.md` `## Summary` or the quicks' goals: one sentence, up to two short paragraphs when big. Entries: one line of at most 30 words, one user-visible effect, at most 12 per type; shorten and merge related ones. Why: long lists go unread.
- Gate 2 is one question with one list, and the user confirms it once. An item gets lettered choices only when it has a choice. Why: the fixed steps are the same in each release; a choice over them is noise. As long-question text, gate 2 is an exception to the form of `start.md`: one numbered question; each item with a choice gets a sub-number (`1.1`, `1.2`, …) with its lettered choices, the recommended one first and marked; the steps line gets no letter; the reply line is `Reply here: yes` (each item at its recommended choice) or the changes, for example `yes, 1.2B`. Why: that form letters each question; the one confirmation has none.
  - the version, and the changelog section as it will be written;
  - the fixed steps on one line, never a list: `Steps: <step> → <step> → … (no choice)`, each in words, not a git command, with its real values (branch names, `v<version>`): the release commit on the unit branch, the merge into the default branch (through the PR with a GitHub remote, else a local merge commit), the pushes (with a remote), the tag `v<version>`, the GitHub release (with a GitHub remote), the project's routine deploy (its deploy script or CI deploy), for a quick when an initiative is active (an unmerged `i-###-` branch in `specstral status`) the merge of the default branch into that branch and its push, and last the delete of the unit branch, local and remote (with a remote). Why: the user sees what the yes covers;
  - each open `## Next`, `## Later`, or `## Backlog` row that the unit may have closed, in `roadmap.md` on the default branch and on the unit branch before step 1 (the one not checked out read with `git show <branch>:.specstral/roadmap.md`, never a switch), picked by meaning from its record (goal, ACs, changelog entries, findings) and the files that its diff changed, also with no ID named: its ID and text, remove or keep; no unrelated row, also not to say it stays. Why: `plan` and `quick` remove only the rows that a unit takes at its start, so a row closed by the way stays;
  - for a quick when an initiative is active: each row that the quick's record names as taken and that only the initiative branch holds, with its text: remove or keep. A remove is a `D-##` row in the record's `## Decisions`, `remove on <initiative branch> after the sync: <row IDs>`, and a commit on that branch at step 7 of `release-order.md`. Why: a resume reads the remove from that row;
  - each open blocker in the unit's `## Blockers`: accept with a reason, a backlog row, or stop the release (the fix then comes as a new milestone through `/specstral:plan`). Offer only these three: `release` changes no code, and a quick never fixes unreleased work. A decided `- Agent:` blocker becomes a `D-##` row in the record's `## Decisions`;
  - each open `- Gate 3: live write: <command>` blocker instead, also a deploy that the unit asks for (when its command is the project's deploy above, list it once, as this item): yes or no, with its exact command; the blocker leaves `## Blockers` in the release commit either way. Why: a unit with `uat: no` and a quick have no `uat` to ask it in, and a resumed release reads the yes from its row (a table row has no line cap):
    - Yes: the write runs once, after the merge, with the deploy (step 5 of `release-order.md`), and is a `D-##` row in the record's `## Decisions`: `live write after the merge: \`<command>\``.
    - No: `- <ID>: Run \`<command>\` (declined live write)` in `roadmap.md` `## Manual actions`, in the release commit;
  - each backlog row added before the previous release: keep, reject, or promote;
  - workspace mode: the client items.
  Write "none" for an empty item. Show the list before any release action, also when the prompt already holds a yes: a yes given before the user saw the list does not count. The user confirms once or edits the list; an edit is the decision, so run the edited list. Ask again only when an edit leaves an item unclear. Why: one confirmation keeps the user's attention for what matters.
- Without a yes (changes declined, "not yet", or no answer): nothing changes, and the summary says what is open. Why: the next `release` starts from the same state.
- After the yes, the order of `release-order.md` `## Order` is a contract: the merge of the default branch into the unit branch, the release commit, the merge (with a GitHub remote, after the CI wait of the ready event), the deploy and live writes, the tag and GitHub release, the initiative sync, and last the delete of the merged unit branch. Why: every release change reaches the default branch through the merge, and the tag comes after every live action.
- Keep the merge message that git or GitHub writes. Never move, delete, or recreate a tag. Why: the commit-msg hook accepts git's messages, and a published tag is history.
- A release to resume: the unit is `released`, and its branch is the current, unmerged branch; or the default branch has its release commit and no tag `v<version>` (`specstral status` names both; with `version_scheme: none`, only `/specstral:release <ID>`). Show the steps that are still to do (from step 3 of `release-order.md`; skip what is done, for example a PR that is already merged; a PR that is ready already gets the ready again, by `## CI wait` there; the live writes are the `live write after the merge` rows of the record, each marked `may have run already`; the step-7 removals are the `remove on` rows) as the gate-2 list (workspace: the client steps too), ask once, and go on from there. Why: the CLI has no transition back from `released`.
- A live write (a `Gate 3: live write:` command, or a deploy) runs only after the user's yes at gate 2, and only once. Why: a live write can be hard to undo, and it reaches real people.
- Never `--no-verify`, never force push. Why: the hooks and the history are the backstop.

## Output

`CHANGELOG.md` for example:

```markdown
# Changelog

<the intro of the template>

## [0.1.1] - 2026-03-09

A new-install fix.

### Fixed

- `bookmarks list` no longer crashes on an empty data file.

## [0.1.0] - 2026-03-02

The first release: save and list links.

### Added

- `bookmarks add <url> [title]` saves a link.
- `bookmarks list` prints the saved links, newest first.
```

## Done when

- With the yes (several quicks: as `release-combined.md` says): the release commit is on the unit branch, the unit is `released`, the default branch has the merge commit, the tag `v<version>` points to it (with semver), and with a remote the default branch, the tag, and the GitHub release are pushed. After a quick, the active initiative branch has the default branch merged in. The merged unit branch is deleted, locally, and on the remote when the remote still had it at a merged sha. The current branch is the default branch.
- Without a yes: no file, state, branch, or tag changed.
- The summary gives the outcome first (the version, or what is open), then one line per merge and tag, decided blocker, backlog row, and live write that ran or became a manual action, without the record's text again, and ends in the form of `close.md`.

## Stop and ask when

- A milestone of the initiative is not `done`, or the quick is not `done`: give the user the next command from `specstral status`.
- A quick has a `**Breaking:**` entry: a breaking change needs an initiative.
- A code merge conflict.
- CI is red on the merged head before the release commit: nothing is released (step 1 of `release-order.md`).
- CI is red, or the CI wait of `gh pr ready` reaches its time limit, or the PR merge fails, after the release commit: do not merge or tag. Show the failure; the unit stays `released` on its branch, and after the fix `/specstral:release <ID>` resumes.
- The deploy or a live write fails after the merge, or the host refuses it after the user's yes (for example a permission mode): do not tag, and ask no second question. Show the failure, or the exact command with the reason `the host blocked it after the user's yes`; after the fix, or after the user runs or allows the command, `/specstral:release <ID>` resumes from step 5 of `release-order.md`. Why: the missing tag is the record of the open step, because no commit may go to the default branch after the merge.
- A step after the tag fails (the GitHub release, the initiative sync, or a branch delete): no resume finds the unit then. Show the failure, and name in the summary each command and taken row still to run or remove, for the user (step 8 of `release-order.md`).
- The user stops the release over a blocker.
