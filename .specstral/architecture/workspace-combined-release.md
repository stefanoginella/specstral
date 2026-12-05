# Workspace combined release

`/specstral:release Q-### Q-### …` in [workspace mode](workspace.md) (M-025, I-005 D-06): the [combined release](combined-release.md) of the root, plus one client release for the set, so the client repo gets one merge, version, changelog section, tag, and GitHub release for all the quicks. A bare D-## is a decision of M-025. The rules of `combined-release.md` and of [workspace release](workspace-release.md) hold, except where this file names another rule. `<path>`, the client default branch `<default>`, `<remote>`, `<owner>/<repo>`, and the fixed write form are those of `workspace-release.md` and [workspace flow](workspace-flow.md).

## Client set

- The client set: the quicks of the set with client commits (a full-SHA line in `## Client commits` of their `Q-###.md`), in the order given (D-04). Why: a quick with no client commit changed nothing in the client repo.
  - Two or more: the client release branch `release/<slug>-<slug>…`, the slugs of the client set in the order given, for example `release/login-timeout-readme-typo` (D-01). It is derived from the set alone, with no stored name, and holds no ID. `release/*` is a client branch name that the guess of the client default branch accepts (`workspace-flow.md` `## Client branches`, D-15).
  - Exactly one: that quick's single client release of `workspace-release.md` (its `fix/<slug>` and its client PR), inside the combined order below, with the client CI wait below.
  - None: every client item is `none`, and nothing is written in the client repo.
- The client changelog section holds the entries of the client set only (report D-11); the client version is the verb's (`## Verb`).
- A quick of the client set whose `fix/<slug>` is already merged (`merged: yes` on its `quick:` line) gets no merge of its own: its client commits are on the client default branch already.

## Verb

`specstral workspace release Q-### Q-### …` (D-02): two or more IDs, each a `Q-###` (another ID among them is a usage error, exit 2). One ID stays the form of `workspace-release.md` `## Verb`.

- Refusals (exit 1): those of the one-ID form, in its order (`setup`, `workspace`, `workspace-config`, `workspace-default`); then rule `state`, with one line per failing ID: an ID named twice, an unknown quick, a quick that is not `done` or `released`, with `Next: specstral status`.
- Each quick's `Q-###.md` is read in the working tree when it holds the quick, else on the quick's `q-###-` branch through git (`ls-tree` and `show`, no checkout), as `status` reads them. Why: before the release the quicks live on several branches; after the root merge, the default branch holds them `released`.
- Output: the facts of the one-ID form, in its order, for the set:
  - `client-branch`: the branch of `## Client set`: the client release branch also when it does not exist yet; with one quick, its `fix/<slug>`, or `none` when the client repo has no branch of that name; with none, `none`. The client release branch ends in ` blocked` when git cannot make it: the client repo holds a branch `release` (`refs/heads/release`, or `refs/remotes/<remote>/release` of any remote), or the part after `release/` is over 200 bytes (F-11, F-24).
  - `merged`: `none` when that branch does not exist.
  - `remote`: the remote of the first quick of the client set whose `branch.<fix/<slug>>.remote` names a remote of the client repo, else that of the client release branch, else `origin` when it exists (F-10); with no client set, as the one-ID form.
  - `version` and `tag`: the highest bump of all the quicks' `changelog:` entries.
  - Then one line per ID, in the order given: `quick: <ID> <fix/<slug>, or none> merged: <yes|no|none> client-commits: <yes|no>`.
- It reads as the one-ID form does: no `gh`, no network command, no client write, facts at the client default branch; the client refs, index, and config are unchanged after each run.

## Input

Before gate 2, in this order, each stop named with its reason, and no write in either repo:

- The checks of `combined-release.md` `## Input` (the resume test first, with the workspace marks of `## Resume`), then the verb with the set: a refusal shows its items and its `Next:` and stops.
- The stops of `workspace-release.md` `## Gate 2` for the set, each named: the `tag:` line ends in ` exists` (also with no client set, as AC-02 and the single release say, F-74); with a client set, also a quick of the client set whose `quick:` line names no branch (`none`: its `fix/<slug>` was deleted or renamed), the client working tree has changes, or the `client-branch:` line ends in ` blocked` (release fewer quicks, or rename the client's `release` branch).
- With two or more quicks in the client set and a GitHub remote: a client repo that allows only rebase merges (by the reads of `workspace-release.md` `## GitHub`) stops the combined release; the user releases each quick on its own (D-05). Why: GitHub does not document what a rebase merge does with the merge commits of the client release branch.
- The GitHub reads before gate 2 read each quick's client PR (`gh pr view fix/<slug> -R <owner>/<repo> --json number,state`), never a PR of the client release branch, which does not exist yet; a quick with no client PR has none to close.
- A refusal or a stop ends the command: no other release is offered or run.

## Conflicts

After the root trial merge, a client trial merge of the client set (D-03): each `fix/<slug>` against the client default branch (`<remote>/<default>` with a remote, else `<default>`; no `fetch` before the yes), then each pair, by the method of `combined-release.md` `## Conflicts`: `merge-tree --write-tree --name-only --no-messages` and `commit-tree <tree> -p <default ref> -m trial`, each in the fixed write form. They add only unreferenced objects: no ref, branch, index, or file. Any other result stops the release before gate 2, with the error shown.

The one conflict question of the root also names each client conflict, by its client files (with the workspace prefix) and its quicks. A drop removes the quick from both repos: no root or client merge, changelog entry, trailer, slug in the client release branch name, or ID in the root branch name; its root and client branches stay unchanged. The verb then runs again with the remaining set (with one quick left, its one-ID form reads it on its `q-###-` branch, `workspace-release.md` `## Verb`, F-23). A drop that leaves one quick turns the release into that quick's single workspace release. A client conflict that appears only after the `fetch` is a code conflict at its merge.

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

1. Root step 1. Then client step 1: with a remote, `fetch <remote>` and the verb again (a `tag`, `version-file`, `changelog`, or `version` fact that differs from gate 2 stops the release, and the new facts go to the user as the gate-2 list of the resume, F-06); `switch -c <client release branch> <remote>/<default>` (without a remote, `<default>`); `merge --no-ff --no-edit fix/<slug>` for each quick of the client set, in the order given; with a remote, `push -u <remote> <client release branch>`; with a GitHub remote, the client release PR as a draft, `gh pr create --draft -R <owner>/<repo> --head <client release branch> --base <default> --title <title> --body-file <file>`; then the client CI wait. A conflict or red client CI is asked as in root step 1; a fix is a client commit on the client release branch, recorded in `## Client commits` of each quick of the client set (F-07). With one quick in the client set: client step 1 of `workspace-release.md` for its `fix/<slug>`.
2. The client release commit on the client release branch, by `workspace-release.md` `## Order` step 2 (made only when the client repo uses a version file or a changelog, reused from an earlier run, never made twice); pushed, and the client CI wait. Red client CI stops the release before the root release commit.
3. Root step 2, the root release commit, with the records (D-08): each quick of the client set gets the client release commit in its `## Client commits` (when one was made) and the client-merge answer as a `D-##` row of its `## Decisions` (the row form of `workspace-release.md` `## Order` step 3). Then root step 3.
4. Root step 4, the root merge; with a root remote, the default branch is pushed (the push of root step 5; a PR merge already did).
5. Unless declined: `gh pr ready <client release branch> -R <owner>/<repo>`, the client CI wait, `gh pr merge <client release branch> -R <owner>/<repo> --merge|--squash` (never `--admin` or `--auto`, and no `--subject` or `--body`: GitHub writes the merge message), then `fetch`, `switch <default>`, `merge --ff-only <remote>/<default>`; without a GitHub remote, the local merge of `workspace-release.md`. A merge that waits or is refused stops the release, as there. Then the client tag on the merge that the PR made (its `mergeCommit`, or the local merge), its push, the client GitHub release, each quick's client PR (`gh pr view fix/<slug> -R <owner>/<repo> --json number,state`, and `gh pr close <n> -R <owner>/<repo> --comment "Released in <client release PR URL>"` for each one still `OPEN`; a quick with no client PR is skipped), and the initiative client sync.
6. Root step 5 (the deploy and the live writes), then root steps 6 to 9: the root tag comes after the client tag.

The client CI wait (D-07), also with one quick in the client set: the wait of `combined-release.md` `## Order`, in the client repo: the workflows of the client's `.github/workflows/` at the head (listed with `show <head>:.github/workflows/` and each read with `show <head>:<path>`, in the read form of `start.md`, which has no `ls-tree`) that the event starts, each `gh` call with `-R <owner>/<repo>`, after each client push and after `gh pr ready`. Before any read, a workflow path with a character other than a letter, a digit, `.`, `_`, `/`, or `-` stops the release and names the file (D-16): a shell runs `$(…)` in a file name, quoted or not. An `other` remote has no CI read: the client's local real checks decide. The single workspace release keeps its own wait (B-121).

With the merge-commit method and two or more quicks in the client set, the client default branch then has one merge commit of the client release branch, whose history holds each `fix/<slug>` through its own merge commit and the one client release commit; with squash, one squash commit of it (AC-04, D-14).

## Declined merge

A no to the client merge alone: the client release branch, with its merges and the client release commit, is pushed with its draft PR; the client default branch, the client tags, and the quicks' client PRs are unchanged; each record's client-merge row says `client merge declined`; the root release ends with its tag; and the root release commit adds one row to `roadmap.md` `## Manual actions`, under the ID of the first quick of the client set (D-08): `- <ID>: Merge the client PR <owner>/<repo>#<n> into <default>, then tag it <tag>` (the variants of `workspace-release.md` `## Declined merge`).

## Resume

A stopped workspace combined release is found by the root resume test of `combined-release.md` `## Resume` (`status` row 3, no change to `status`), or, also with `version_scheme: none`, when the quicks of the set are `released` in the working tree and a record's client-merge `D-##` row is not `client merge declined` while its client tag is missing (or, with no tag, the client release branch is unmerged) (F-03). With `version_scheme: none`, the `Next:` line of `status` does not name such a stop: the stop names `/specstral:release <each ID>` itself.

`/specstral:release <each ID>` then runs the verb with the set; with a client set, the client stops of `## Input` but the tag (a clean client working tree, no ` blocked` branch) run again. It reads the client release branch (the merges that it lacks, its client release commit), its PR (`gh pr view <client release branch> -R <owner>/<repo> --json number,state,isDraft,mergeCommit`; with one quick, its `fix/<slug>` PR), each quick's client PR, and after the root release commit the client-merge `D-##` row of the records (a `client merge declined` row leaves no client step). Each of these reads names its branch or ref, so none needs a checkout. It shows only the remaining root and client steps as the gate-2 list, asks once, and after the yes, before the first remaining client step, switches the client repo to the client release branch when it is unmerged and not current (with one quick in the client set, to its `fix/<slug>`) (F-04, F-73: a switch is a client write, so it never runs before the yes); then it finishes the order above. The version and the tag come from the records once the root release commit exists, never from the verb's next version. No second client release commit: the reuse rule and the records name it.

## Client text

The client release branch name holds only slugs. The client release PR title is the client release commit's subject (`chore: release <next tag, else the next version, else the date>`), its body the client changelog section (with no client changelog: the entries of the client set as a list). The close comment is `Released in <client release PR URL>`. The branch name, the merge messages (git's or GitHub's own), the client release commit, the PR title and body, the client tag and its message, the client changelog section, the client GitHub release, and the close comments hold no Specstral ID (in any case, `q-001` too), `.specstral/` path, `Refs:` line, or the word Specstral. Each body and note goes through a file in `.specstral/.local/tmp/`, written with the file tools, never a shell argument or a shell heredoc.
