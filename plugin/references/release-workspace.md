# Release workspace rules

The rules of `release` in workspace mode: the root release of the release skill, plus the merge of the unit's client branch into the client default branch, and the client's version, changelog, tag, and GitHub release only when the client repo already uses them. The release skill reads this file only when `.specstral/config.yaml` has a `workspace:` key line; without it, no rule of this file applies. Below, `<path>` is the workspace path without its trailing slash; the client branch is `feat/<initiative slug>` for an initiative and `fix/<quick slug>` for a quick; `<default>` and `<owner>/<repo>` are facts of the verb (`## Invariants`), and `<remote>` is the client branch's remote (`config --get branch.<client branch>.remote` in the read form, else `origin`).

## Goal

The client's team gets the unit's code on its default branch as its own release: the client branch merged after the user's yes at gate 2, with a version, a changelog section, a tag, and a GitHub release in the forms that its repo already uses, and no trace of Specstral. The readers are the user, who confirms one gate-2 list with the client items; the client's team, who reads the client history, tags, changelog, and GitHub releases; and a later `release <ID>`, which resumes from the root record and the client repo. Failure modes to avoid: a client write (`fetch` included) or a `gh` write before the yes; a client item that the client repo does not use (a new tag scheme, a new changelog, a version file that it never bumps, a first GitHub release); a Specstral ID, `.specstral/` path, `Refs:` line, or the word Specstral in a client text; `--admin` or `--auto` on the client PR merge; the root tag before the client merge and tag; a second client release commit on a resume.

## Invariants

- The client facts come from `specstral workspace release <ID>`, read-only: one `key: value` line each (`client-branch`, `default-branch`, `remote`, `merged`, `tag`, `version-file`, `changelog`, `version`), `none` for what the client repo does not use or hold. Run it for gate 2 and for a resume; detect no tag, version, or changelog yourself. A refusal (exit 1): show its items and its `Next:`, change nothing, and stop. Why: the CLI's detection rules are tested, and the facts are read at the client default branch, so a resume does not bump twice.
- Client git: each write in the client repo (`switch`, `add`, `commit`, `fetch`, `merge`, `tag`, `push`) runs as `git -C '<path>' -c core.hooksPath=/dev/null -c core.fsmonitor=false -c gc.auto=0 -c maintenance.auto=false -c submodule.recurse=false -c push.recurseSubmodules=no --no-pager <command>`, with `-m` or `--no-edit` for each command that writes a message; each other client git command is a read in the form of the workspace line of `<plugin root>/references/start.md` (`rev-parse --verify --quiet` and `merge-base --is-ancestor` included). No bare `cd` into the client folder. Edit the version file and the changelog with your file tools, and stage them by path (`add -- <file>…`). Why: the client's hooks, fsmonitor, pager, editor, and config programs never run on the host.
- GitHub (`remote: github <owner>/<repo>`): each `gh` call takes `-R <owner>/<repo>` and runs from the root, never in the client folder. The reads, before gate 2: the merge methods, `gh repo view -R <owner>/<repo> --json mergeCommitAllowed,squashMergeAllowed,rebaseMergeAllowed`, narrowed by the rules of the client default branch, `gh api repos/<owner>/<repo>/rules/branches/<default>` (a `pull_request` rule's `allowed_merge_methods`; a `required_linear_history` rule rules out a merge commit; a `merge_queue` rule); the client PR, `gh pr view <client branch> -R <owner>/<repo> --json number,state`; and whether the client repo makes GitHub releases, `gh release view <latest tag> -R <owner>/<repo>`. Why: these reads work with a read-only token, and a ruleset narrows the repo flags.
- Gate 2: the root gate-2 list adds the client items, before any change in either repo:
  - the client merge: the client branch into `<default>`, through the client PR `<owner>/<repo>#<n>` with a GitHub remote, else a local merge commit, pushed when the client has a remote. Its method: a merge commit when the client repo allows it; else its allowed method (squash, else rebase), with the note that the AC-test commit then stays only on the client branch, and the root record keeps its SHA. The user can decline the client merge alone (`## Declined merge`);
  - the client version (the `version-file` and its next version), the client changelog section as it will be written, the client tag (`<latest> -> <next>`), and the client GitHub release, each with its source (the file, the latest tag, the latest tag's GitHub release), or `none`;
  - for a quick, when the active initiative's client branch (`feat/<initiative slug>`) exists: the merge of `<default>` into it, and its push with a remote.
  A unit with `client-branch: none` and no full-SHA line in its records' `## Client commits`: each client item is `none`, and the release is the root release.
- The client release commit, only when `version-file` or `changelog` is not `none`: the version file set to the next version, and a changelog section above the newest one, in its heading form (`changelog`'s form, with the version and today's date) and its `###` type groups (none for a `flat` form), the unit's entries written for the client's users. The message: `chore: release <next tag, else the next version>`, with no trailer, unless a client convention adopted into the root `.specstral/` files says otherwise. Why: the one who merges gets the release notes in the PR, also after a decline.
- Client text: the client release commit message, the client merge message (git's or GitHub's own, never rewritten), the client tag and its message, the client changelog section, and the client GitHub release title and notes hold no Specstral ID (a global ID such as `Q-004`, or a local one such as `AC-01` or `D-03`), `.specstral/` path, `Refs:` line, or the word Specstral, in any case. Why: the client's team reads them as its own work.
- The root record: the root release commit also writes the client release commit in `## Client commits` (`- <full SHA>: <subject>`) of the `Q-###.md` of a quick, or of the `report.md` of the initiative's last milestone, and the gate-2 client-merge answer as the next `D-##` row of that record's `## Decisions` (add the section with the template's table when it is missing): `client merge after the root merge: <merge|squash|rebase>, tag <client tag>` (`, no tag` when `tag` is `none`), or `client merge declined`. Why: a resume reads the yes, the method, and the tag from the record, as it reads a live write.
- The client merge with a GitHub remote: `gh pr ready <client branch> -R <owner>/<repo>`, then `gh pr merge <client branch> -R <owner>/<repo>` with `--merge`, `--squash`, or `--rebase` by the gate-2 method. Never `--admin`, and never `--auto`, also when gh's refusal suggests them. Then `fetch <remote>`, `switch <default>`, and `merge --ff-only <remote>/<default>`. Without a GitHub remote: `switch <default>` (with a remote, first `fetch <remote>` and `merge --ff-only <remote>/<default>`), `merge --no-ff --no-edit <client branch>`, and with a remote `push <remote> <default>`. Why: a bypass overrides the client's rules, and the push of the client default branch can deploy, so it is a live write that only the gate-2 yes covers.
- A merge that waits: on a branch with a `merge_queue` rule, `gh pr merge` enqueues the PR: stop with "the client PR waits in the merge queue". A refused merge (a missing review or check, a conflict): stop with gh's reason. Nothing after the merge runs then: no client tag, no root deploy or live write, no root tag. Show the reason and the `Next:` line of `specstral status`: `/specstral:release <ID>` resumes once the client PR is merged or can be merged. Why: the missing root tag is the record of the open step.
- The client tag, only when `tag` is not `none`: an annotated tag on the client merge commit (the tip of `<default>` after the merge, fast-forwarded with `fetch` and `merge --ff-only` when it lacks the PR's merge commit), `tag -a <tag> -m "<tag>" <commit>`, and with a remote `push <remote> refs/tags/<tag>`. The client GitHub release, only when `gh release view <latest tag>` found one: write the changelog section, without its heading, to a file in `.specstral/.local/tmp/`, run `gh release create <tag> -R <owner>/<repo> --verify-tag --title <tag> --notes-file <file>`, and remove the file. Never move, delete, or recreate a client tag. Why: a published tag is the client's history.

## Order

After the yes, this order replaces the root order of the release skill (its steps by number):

1. Root step 1. Then client step 1: `switch <client branch>`; with a remote, `fetch <remote>`, `merge --no-edit <remote>/<default>`, `push <remote> <client branch>`, and wait for the client's CI on that head (with GitHub, `gh pr checks <client branch> -R <owner>/<repo>`; no checks reported is no client CI); without a remote, `merge --no-edit <default>`. A client conflict and red client CI are asked as in root step 1; a fix is a client commit with its `## Client commits` line.
2. The client release commit on the client branch, also when the user declined the client merge; with a remote, push it and wait for the client's CI.
3. Root step 2, the release commit, with the root record of `## Invariants`; then root step 3.
4. Root step 4, the root merge.
5. Unless declined: the client merge, the client tag and its push, and the client GitHub release. For a quick, the sync: `switch feat/<initiative slug>`, `merge --no-edit <default>` (a conflict asked as in root step 1), with a remote `push <remote> feat/<initiative slug>`, then `switch <default>`.
6. Root step 5: the deploy and the live writes with a yes.
7. Root step 6, the root tag, then root step 7.

Why: the root tag comes after every live action, and the push of the client default branch is one.

## Declined merge

A no to the client merge: the client release commit still goes on the client branch and its draft PR; the client default branch and the client tags stay unchanged; the root release goes on to its tag; and the root release commit adds `- <ID>: Merge the client PR <owner>/<repo>#<n> into <default>, then tag it <tag>` to `roadmap.md` `## Manual actions` (without a GitHub remote, `the client branch <client branch>` in place of the PR; with `tag: none`, no tag part). Why: the one who merges for the client gets the release notes in the PR and the tag in the row.

## Resume

A release that stopped after the root release commit (`specstral status` names `/specstral:release <ID>`): run the verb, read the record's client-merge `D-##` row, and with a GitHub remote `gh pr view <client branch> -R <owner>/<repo> --json state,mergeCommit`. Show and run only the client steps still to do, in the order above:

- the client merge, unless `merged: yes` or the PR is `MERGED`;
- the client tag of the `D-##` row, unless `rev-parse --verify --quiet refs/tags/<tag>` finds it;
- the client GitHub release, unless `gh release view <tag>` finds it;
- the quick sync, unless `<default>` is an ancestor of the initiative's client branch (`merge-base --is-ancestor`).

The client release commit is never made twice: the record's `## Client commits` line names it. The version and the tag come from the `D-##` row, never from the verb's next version. Why: once the client tag exists, the verb reads it as the latest tag.

A `client merge declined` row has no client step to resume.

## Done when

- With the yes to the client merge: the client default branch holds the merge of the client branch (pushed with a remote), the client tag points at it and is pushed when the client repo uses tags, the client GitHub release exists when the client repo makes them, a quick's initiative client branch holds the merge of the client default branch, and the root tag came after them.
- With a declined client merge: the client release commit is on the client branch and its draft PR, the client default branch and tags are unchanged, `roadmap.md` has the manual action, and the root release ends with its tag.
- A merge that waits or is refused: no client tag and no root tag, and the summary names the reason and `/specstral:release <ID>`.
- The record's `## Client commits` names the client release commit, and its `## Decisions` holds the client-merge row.
- No client text holds a Specstral ID, `.specstral/` path, `Refs:` line, or the word Specstral.
