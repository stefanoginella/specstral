# Triage commit

The write and commit rules of `triage`: the session reads this file after the user's yes to a proposal that changes a row, before the first write or switch. The steps named here are the steps of the triage skill's order. `<plugin root>` is the folder that holds this `references/` folder.

## Goal

One `docs` commit of `roadmap.md` alone on the default branch, as the user approved it, with a message that lists each row change, and the user back on the start point. The readers are the user, who reads the commit in the history, and the later commands that start from the default branch. Failure modes to avoid: a write over an edit that the user made after the proposal; a row or row text from anywhere but the approved proposal; a commit that holds another file; a message that leaves a row change out; a failure that leaves the user on another branch or with a half-written `roadmap.md`.

## Invariants

- Step 6 of the skill writes nothing when the approved proposal changes no row. Else run the check of step 2 again, right before any switch or write, also when the default branch is checked out and no switch is needed: a line now: stop, name each changed file, and write nothing. Why: the yes can come in a later turn, after the user edited files, and a write would overwrite an edit of `roadmap.md`.
- Else run `specstral new B` once per new backlog row of the input and per moved row with no ID, switch to the default branch when another branch is checked out, write `roadmap.md` with the file tools, never a shell write (row text comes from the input; with no `roadmap.md`, from `<plugin root>/templates/roadmap.md`, with only the sections that have rows and no comments), write the commit message of `## Commit` with the file tools to `.specstral/.local/tmp/triage-commit.txt`, and commit `roadmap.md` alone (`git add .specstral/roadmap.md && git commit -F .specstral/.local/tmp/triage-commit.txt -- .specstral/roadmap.md`). The `commit-msg` hook refuses the message: rewrite the message file as its `Next:` says and commit again, before any removal or switch. Why: with the message in a file, a backtick or `$` of a row never reaches the shell; a refused message is the triage's own text, fixed in place.
- After the commit, remove that message file, and switch back to the start point: the branch the triage started from, or, from a detached HEAD, its commit (`git switch --detach <sha>`). Why: an active initiative's work goes on on its branch.
- Step 7 is the undo on any other failure in step 6 (the skill names them). Undo only the triage's own uncommitted change of `roadmap.md` (staged and in the tree), remove the message file, switch back to the start point when that switch works, ask nothing more, and name the failure and the branch the user is on. Why: the user's tree and branch end as they began, and only the user decides on a hook's refusal.
- The written `## Backlog` holds each new text as the approved proposal shows it, and each checked row that stays with its date (`<plugin root>/references/triage-check.md`); no other word of these rows changes. A row moved from another section stands there with its text, ID, and dates, by the same file. Why: the user approved only the shown words.
- The written `## Next` holds the rows in their row form, without the reasons, in the approved order; a section left with no row leaves the file. Why: the reasons are for the answer; `roadmap.md` holds rows (`<plugin root>/references/close.md`: no empty section).

## Commit

The commit: one `docs` commit of `roadmap.md` alone, on the default branch. Its subject names the main change of the approved proposal, never one fixed text; its body lists each row that the commit moves (in the order, or from another section: `- Backlog: moved B-013 from Deferred`, with its new ID when it had none), adds, changes (its text, its named IDs, a `Source:`, a `rotate` row), merges, rejects, or removes (a `## Next` row, or a `Quick:` row with no ID left), one line each, and the checked rows that stay as one list of IDs or ranges, over more lines when it is long. Each line of the commit subject and body is at most 72 characters (the `commit-msg` hook). Why: the history tells one triage from another, and a body that leaves a change out reads as the full list. For the proposal of `<plugin root>/skills/triage/SKILL.md` `## Output`:

```
docs: put folders before export in the roadmap

- Next: Folders moved up to 1, before Export (B-003)
- Next: Export moved down to 2, after Folders (B-004)
- Next: added Quick: List and add fixes (B-001, B-002)
- Backlog: merged B-009 into B-001, with the merged text
- Backlog: rejected B-005, the same as B-002
- Backlog: rejected B-010, done (src/cli.ts:18)
- Backlog: new text of B-011, without the title part
- Backlog: new text of B-012, without its passed condition
- Backlog: checked B-002 to B-004, B-011, B-012
- Manual actions: added rotate PAYMENTS_TEST_KEY
```

## Done when

- After a yes to a change: one `docs` commit on the default branch, its subject naming the main change and its body listing each row change, changes only `roadmap.md`, as approved (a shown `rotate` row included), every other row byte-equal; nothing is pushed; the start point (the branch, or the commit of a detached HEAD) is checked out again.
