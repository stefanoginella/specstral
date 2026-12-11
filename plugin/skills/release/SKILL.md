---
name: release
description: Release the active initiative or done quicks: version, changelog, merge, and tag, after one confirmation. Usage: /specstral:release [I-### | Q-### …]
disable-model-invocation: true
---

# Release

## Goal

One released unit: its branch merged into the default branch with a merge commit, a `CHANGELOG.md` section for the version, the `released` state, and a tag, after one confirmation. The unit is the active initiative, one `done` quick, or two or more `done` quicks together (`release-combined.md`); a hotfix is a quick and its release. The readers are the user, who confirms the gate-2 list, and the project's users, who read `CHANGELOG.md`.

Good looks like: one gate-2 list that shows every action and choice, so the user answers once; a short changelog for users; every release change in one release commit on the unit branch, so it reaches the default branch only through the merge. Failure modes to avoid: a file written or a state changed before the user's yes; a second question after the yes; a direct commit on the default branch; a rewritten merge message or a moved tag.

## Read first

- `${CLAUDE_PLUGIN_ROOT}/references/start.md`, run with the ID (several IDs: none). Without an ID, use the unit in the `Next:` line.
- Two or more IDs, or a `Next:` line with several: `${CLAUDE_PLUGIN_ROOT}/references/release-combined.md`, first.
- `${CLAUDE_PLUGIN_ROOT}/references/close.md`
- The record of the unit: for an initiative, the `## Summary` of its `plan.md` and the `report.md` of each milestone; for a quick, its `Q-###.md`. Read the `changelog:` list, `## Blockers`, and `## Findings`. Also `roadmap.md`, and `CHANGELOG.md` when it exists.
- Before you create `CHANGELOG.md`: `${CLAUDE_PLUGIN_ROOT}/templates/changelog.md`.
- With a `workspace:` key in `.specstral/config.yaml`: `${CLAUDE_PLUGIN_ROOT}/references/release-workspace.md`.
- Before the gate-2 list, also on a resume: `${CLAUDE_PLUGIN_ROOT}/references/release-order.md`, the order and the CI wait.

## Invariants

- Release only the active initiative with all its milestones `done`, or `done` quicks. Why: a release ships whole units, and the default branch stays releasable.
- Write nothing and change no state before the user's yes: no file, no commit, no merge, no tag. Why: gate 2 is the user's decision.
- The version (`version_scheme: semver`):
  - Current version: the latest `v*` tag; else the version in `version_files` (brownfield). With neither, the first release is 0.1.0, with no bump.
  - Bump, from the unit's entries: an entry with `**Breaking:**` → major; `Added`, `Changed`, `Deprecated`, or `Removed` → minor; only `Fixed` or `Security` → patch. An initiative bumps at least minor. A quick bumps patch or minor. Before 1.0, a major bump is a minor one; 1.0 is the user's choice.
  - With `version_scheme: none`: no version and no tag; the changelog heading is the date.
  Why: the bump comes from the units, not from commit messages.
- The changelog: the unit's entries, grouped by type in this order: Added, Changed, Deprecated, Removed, Fixed, Security, only types with entries, under the heading `## [<version>] - <YYYY-MM-DD>`, above older releases. Link references only with a GitHub remote. Why: Keep a Changelog 2.0.0, the template's format.
- The section opens with a summary of what the version brings users, from the `plan.md` `## Summary` or the quicks' goals: one sentence, up to two short paragraphs when big. Entries: one line of at most 30 words, one user-visible effect, at most 12 per type; shorten and merge related ones. Why: long lists go unread.
- Gate 2 is one question with one list, and the user confirms it once. An item gets lettered choices only when it has a choice; the steps line gets none. Why: the fixed steps are the same in each release; a choice over them is noise. As long-question text, gate 2 is an exception to the form of `start.md`: one numbered question; each item with a choice gets a sub-number (`1.1`, `1.2`, …) with its lettered choices, the recommended one first and marked; the reply line is `Reply here: yes` (each item at its recommended choice) or the changes, for example `yes, 1.2B`. Why: that form letters each question; the one confirmation has none.
  - the version, and the changelog section as it will be written;
  - the fixed steps on one line, never a list: `Steps: <step> → <step> → … (no choice)`, each in words, not a git command, with its real values (branch names, `v<version>`): the release commit on the unit branch, the merge into the default branch (through the PR with a GitHub remote, else a local merge commit), the pushes (with a remote), the tag `v<version>`, the GitHub release (with a GitHub remote), the project's routine deploy (its deploy script or CI deploy), for a quick when an initiative is active (an unmerged `i-###-` branch in `specstral status`) the merge of the default branch into that branch and its push, and last the delete of the unit branch, local and remote (with a remote). Why: the user sees what the yes covers;
  - each open `## Next`, `## Later`, or `## Backlog` row that the unit may have closed, in `roadmap.md` on the default branch and on the unit branch before step 1 (the one not checked out read with `git show <branch>:.specstral/roadmap.md`, never a switch), picked by meaning from its record (goal, ACs, changelog entries, findings) and the files of its diff, also with no ID named: its ID and text, remove or keep. Why: `plan` and `quick` remove only the rows that a unit takes at its start, so a row closed by the way stays;
  - for a quick when an initiative is active: each row that the quick's record names as taken and that only the initiative branch holds, with its text: remove or keep. A remove: the `remove on` `D-##` row of step 2 of `release-order.md`, committed at step 7. Why: a resume reads it there;
  - each open blocker in the unit's `## Blockers`: accept with a reason, a backlog row, or stop the release (the fix then comes as a new milestone through `/specstral:plan`). Offer only these three: `release` changes no code, and a quick never fixes unreleased work. A decided `- Agent:` blocker becomes a `D-##` row in the record's `## Decisions`;
  - each open `- Gate 3: live write: <command>` blocker instead, also a deploy that the unit asks for (the project's deploy above: list it once, here): yes or no, with its exact command; the blocker leaves `## Blockers` in the release commit either way. Why: a unit with `uat: no` and a quick have no `uat` to ask it in; a resume reads the yes from its row:
    - Yes: the write runs once, after the merge, with the deploy (step 5 of `release-order.md`), and is a `D-##` row in the record's `## Decisions`: `live write after the merge: \`<command>\``.
    - No: `- <ID>: Run \`<command>\` (declined live write)` in `roadmap.md` `## Manual actions`, in the release commit;
  - each `## Backlog` row due at a milestone in `## Milestones` of the released initiative's `plan.md`, or by a real `YYYY-MM-DD` date that is today or earlier (`date +%F`), in both reads of the closed rows (a quick: date rows only): its `B-###` and text, keep (recommended), reject, or promote by step 2 of `release-order.md` (`promote as Quick: Sort by title (B-001)`); only keep or reject when a `## Next` row in those reads names its `B-###`. Not a row due at another milestone, a later date, or a value that is no real date or `M-###`. Why: it waits on this work or on a date that has come; keep, as `plan` names it again; a promote would add a second `## Next` row;
  - workspace mode: the client items.
  A row that fits several items is named once, in the first it fits: closed by the unit, taken on the initiative branch only, due; an empty item, also one whose rows all fit an earlier one, is a bare "none". Why: one row could get remove and promote. No item names a row that the unit branch removed since `git merge-base <default branch> <unit branch>`. Why: the unit took or rejected it, and the merge keeps that. Besides the rows of the gate-2 items, the list names no open roadmap row by its ID or text, also not to say it stays; one line may count them (`Other roadmap rows: 3, unchanged`). A named row's ID shows only on the first line of its item and in the `## Next` row of its promote choice: never in another choice or item, a summary line of the list, or the reply line; a `## Next` row that names it shows in its item by its text without IDs (`Quick: Blank list file`), with what a remove or reject does to it (step 2 of `release-order.md`). Why: an untouched or repeated row is noise at the gate. Show the list before any release action, also when the prompt holds a yes, which does not count. The user may edit the list; an edit is the decision: run the edited list, and ask again only when an edit leaves an item unclear. Why: one confirmation keeps the user's attention.
- Without a yes (changes declined, "not yet", or no answer): nothing changes, and the summary says what is open. Why: the next `release` starts from the same state.
- After the yes, the order of `release-order.md` `## Order` is a contract. Why: every release change reaches the default branch through the merge, and the tag comes after every live action.
- Keep the merge message that git or GitHub writes. Never move, delete, or recreate a tag. Why: the commit-msg hook accepts git's messages, and a published tag is history.
- A release to resume: the unit is `released`, and its branch is the current, unmerged branch; or the default branch has its release commit and no tag `v<version>` (`specstral status` names both; with `version_scheme: none`, only `/specstral:release <ID>`). Show the steps still to do (from step 3 of `release-order.md`; skip what is done, such as a merged PR; a ready PR: step 4 there; the live writes are the `live write after the merge` rows of the record, each marked `may have run already`; the step-7 removals are the `remove on` rows) as the gate-2 list (workspace: the client steps too), ask once, and go on from there. Why: the CLI has no transition back from `released`.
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

- With the yes (several quicks: as `release-combined.md` says): the release commit is on the unit branch, the unit is `released`, and `release-order.md` `## Done when` holds. After a quick, the active initiative branch has the default branch merged in.
- Without a yes: no file, state, branch, or tag changed.
- The summary gives the outcome first (the version, or what is open), then one line per merge and tag, decided blocker, backlog row, and live write that ran or became a manual action, without the record's text again, and ends in the form of `close.md`.

## Stop and ask when

- A milestone of the initiative is not `done`, or the quick is not `done`: give the user the next command from `specstral status`.
- A quick has a `**Breaking:**` entry: a breaking change needs an initiative.
- A code merge conflict.
- CI is red on the merged head before the release commit: nothing is released.
- CI is red, or the CI wait of `gh pr ready` reaches its time limit, or the PR merge fails, after the release commit: do not merge or tag. Show the failure; the unit stays `released`, and after the fix `/specstral:release <ID>` resumes.
- The deploy or a live write fails after the merge, or the host refuses it after the user's yes: do not tag, and ask no second question (step 5 of `release-order.md`).
- A step after the tag fails: no resume finds the unit then (step 8 of `release-order.md`).
- The user stops the release over a blocker.
