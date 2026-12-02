# Workspace combined release

`/specstral:release Q-### Q-### …` in [workspace mode](workspace.md) (M-025, I-005 D-06): the [combined release](combined-release.md) of the root, plus one client release for the set, so the client repo gets one merge, version, changelog section, tag, and GitHub release for all the quicks. A bare D-## is a decision of M-025. The rules of `combined-release.md` and of [workspace release](workspace-release.md) hold, except where this file names another rule. `<path>`, the client default branch `<default>`, `<remote>`, `<owner>/<repo>`, and the fixed write form are those of `workspace-release.md` and [workspace flow](workspace-flow.md).

## Client set

- The client set: the quicks of the set with client commits (a full-SHA line in `## Client commits` of their `Q-###.md`), in the order given (D-04). Why: a quick with no client commit changed nothing in the client repo.
  - Two or more: the client release branch `release/<slug>-<slug>…`, the slugs of the client set in the order given, for example `release/login-timeout-readme-typo` (D-01). It is derived from the set alone, with no stored name, and holds no ID.
  - Exactly one: that quick's single client release of `workspace-release.md` (its `fix/<slug>` and its client PR), inside the combined order below.
  - None: every client item is `none`, and nothing is written in the client repo.
- The client changelog section holds the entries of the client set; the client version is the verb's (`## Verb`).

## Verb

`specstral workspace release Q-### Q-### …` (D-02): two or more IDs, each a `Q-###` (another ID among them is a usage error, exit 2). One ID stays the form of `workspace-release.md` `## Verb`.

- Refusals (exit 1): those of the one-ID form, in its order (`workspace`, `workspace-config`, `workspace-default`); then rule `state`, with one line per failing ID: an ID named twice, an unknown quick, a quick that is not `done` or `released`, with `Next: specstral status`.
- Each quick's `Q-###.md` is read in the working tree when it holds the quick, else on the quick's `q-###-` branch through git (`ls-tree` and `show`, no checkout), as `status` reads them. Why: before the release the quicks live on several branches; after the root merge, the default branch holds them `released`.
- Output: the facts of the one-ID form, in its order, for the set: `client-branch` is the branch of `## Client set` (the client release branch also when it does not exist yet; with one quick, its `fix/<slug>`, or `none` when the client repo has no branch of that name; with none, `none`); `merged` is `none` when that branch does not exist; `remote` is read for that branch; `version` and `tag` take the highest bump of all the quicks' `changelog:` entries. Then one line per ID, in the order given: `quick: <ID> <fix/<slug>, or none> merged: <yes|no|none> client-commits: <yes|no>`.
- It reads as the one-ID form does: no `gh`, no network command, no client write, facts at the client default branch; the client refs, index, and config are unchanged after each run.

## Input

Before gate 2, in this order, each stop named with its reason, and no write in either repo:

- The checks of `combined-release.md` `## Input` (the resume test first), then the verb with the set: a refusal shows its items and its `Next:` and stops.
- The stops of `workspace-release.md` `## Gate 2` for the set, each named: a quick of the client set whose `quick:` line names no branch (`none`: its `fix/<slug>` was deleted or renamed); the `tag:` line ends in ` exists`; with a client set, the client working tree has changes.
- With two or more quicks in the client set and a GitHub remote: a client repo that allows only rebase merges (by the reads of `workspace-release.md` `## GitHub`) stops the combined release; the user releases each quick on its own (D-05). Why: GitHub does not document what a rebase merge does with the merge commits of the client release branch.
- A refusal or a stop ends the command: no other release is offered or run.

## Conflicts

After the root trial merge, a client trial merge of the client set (D-03): each `fix/<slug>` against the client default branch (`<remote>/<default>` with a remote, else `<default>`; no `fetch` before the yes), then each pair, by the method of `combined-release.md` `## Conflicts`: `merge-tree --write-tree --name-only --no-messages` and `commit-tree <tree> -p <default ref> -m trial`, each in the fixed write form. They add only unreferenced objects: no ref, branch, index, or file. Any other result stops the release before gate 2, with the error shown.

The one conflict question of the root also names each client conflict, by its client files (with the workspace prefix) and its quicks. A drop removes the quick from both repos: no root or client merge, changelog entry, trailer, slug in the client release branch name, or ID in the root branch name; its root and client branches stay unchanged. The verb then runs again with the remaining set. A drop that leaves one quick turns the release into that quick's single workspace release. A client conflict that appears only after the `fetch` is a code conflict at its merge.

## Gate 2

One question: the root list of `combined-release.md` `## Gate 2`, plus the client items, each with its source or `none`:

- the client release branch from the client default branch (after the `fetch`), and the merge of each `fix/<slug>` of the client set into it, in the order given;
- the client release PR (a draft after the first push, then marked ready) and its merge method (D-05): a merge commit when the client repo allows it, else squash, with the note that each quick's client commits then stay only on their branches and the root records keep their SHAs; without a GitHub remote, a local merge commit, pushed with a remote. The user can decline the client merge alone (`## Declined merge`);
- one client version, changelog section, tag, and GitHub release, by `workspace-release.md` `## Gate 2`;
- the close of each quick's client PR that is still open after the client release PR merges, with a comment that links the client release PR (D-06);
- the initiative client sync, once for the set.

With one quick in the client set, the client items are that quick's single client release; with none, each client item is `none`. No write in either repo before the yes, a client `fetch` included, or after a no.

## Order

After the yes, this order replaces the order of `combined-release.md` (its steps by number):

1. Root step 1. Then client step 1: with a remote, `fetch <remote>` and the verb again (a `tag`, `version-file`, `changelog`, or `version` fact that differs from gate 2 is a new gate 2); `switch -c <client release branch> <remote>/<default>` (without a remote, `<default>`); `merge --no-ff --no-edit fix/<slug>` for each quick of the client set, in the order given; with a remote, `push -u <remote> <client release branch>`; with a GitHub remote, the client release PR as a draft, `gh pr create --draft -R <owner>/<repo> --head <client release branch> --base <default> --title <title> --body-file <file>`; then the client CI wait. A conflict or red client CI is asked as in root step 1. With one quick in the client set: client step 1 of `workspace-release.md` for its `fix/<slug>`.
2. The client release commit on the client release branch, by `workspace-release.md` `## Order` step 2 (made only when the client repo uses a version file or a changelog, reused from an earlier run, never made twice); pushed, and the client CI wait.
3. Root step 2, the root release commit, with the records (D-08): each quick of the client set gets the client release commit in its `## Client commits` and the client-merge answer as a `D-##` row of its `## Decisions` (the row form of `workspace-release.md` `## Order` step 3). Then root step 3.
4. Root step 4, the root merge, and the root push.
5. Unless declined: `gh pr ready <client release branch> -R <owner>/<repo>`, the client CI wait, `gh pr merge <client release branch> -R <owner>/<repo> --merge|--squash` (never `--admin` or `--auto`), then `fetch`, `switch <default>`, `merge --ff-only <remote>/<default>`; without a GitHub remote, the local merge of `workspace-release.md`. A merge that waits or is refused stops the release, as there. Then the client tag on the merge that the PR made (its `mergeCommit`, or the local merge), its push, the client GitHub release, each quick's client PR (`gh pr view fix/<slug> -R <owner>/<repo> --json number,state`, and `gh pr close <n> -R <owner>/<repo> --comment "Released in <client release PR URL>"` for each one still `OPEN`), and the initiative client sync.
6. Root step 5, then root steps 6 to 8: the root tag comes after the client tag.

The client CI wait (D-07): the wait of `combined-release.md` `## Order`, in the client repo: the workflows of the client's `.github/workflows/` at the head (read with `ls-tree` and `show` in the read form) that the event starts, each `gh` call with `-R <owner>/<repo>`, after each client push and after `gh pr ready`. An `other` remote has no CI read: the client's local real checks decide. The single workspace release keeps its own wait (B-121).

The client default branch then has one merge commit of the client release branch, whose history holds each `fix/<slug>` through its own merge commit and the one client release commit.

## Declined merge

A no to the client merge alone: the client release branch, with its merges and the client release commit, is pushed with its draft PR; the client default branch, the client tags, and the quicks' client PRs are unchanged; each record's client-merge row says `client merge declined`; the root release ends with its tag; and the root release commit adds one row to `roadmap.md` `## Manual actions`, under the first quick's ID (D-08): `- <ID>: Merge the client PR <owner>/<repo>#<n> into <default>, then tag it <tag>` (the variants of `workspace-release.md` `## Declined merge`).

## Resume

A stopped workspace combined release is found by the root resume test of `combined-release.md` `## Resume` (`status` row 3, no change to `status`). `/specstral:release <each ID>` then runs the verb with the set, and reads the client release branch (the merges that it lacks, its client release commit), its PR (`gh pr view <client release branch> -R <owner>/<repo> --json number,state,isDraft,mergeCommit`), each quick's client PR, and after the root release commit the client-merge `D-##` row of the records. It shows only the remaining root and client steps as the gate-2 list, asks once, and finishes the order above. The version and the tag come from the records once the root release commit exists, never from the verb's next version. No second client release commit: the reuse rule and the records name it.

## Client text

The client release branch name holds only slugs. The client release PR title is the client release commit's subject (`chore: release <next tag, else the next version, else the date>`), its body the client changelog section; the close comment is `Released in <client release PR URL>`. The branch name, the merge messages (git's or GitHub's own), the client release commit, the PR title and body, the client tag and its message, the client changelog section, the client GitHub release, and the close comments hold no Specstral ID, `.specstral/` path, `Refs:` line, or the word Specstral. Each body and note goes through a file in `.specstral/.local/tmp/`, never a shell argument.
