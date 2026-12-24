# Workspace combined release

`/specstral:release Q-### Q-### …` in [workspace mode](workspace.md) (M-025, I-005 D-06): the [combined release](combined-release.md) of the root, plus one client release for the set, so the client repo gets one merge, version, changelog section, tag, and GitHub release for all the quicks. A bare D-## is a decision of M-025. The rules of `combined-release.md` and of [workspace release](workspace-release.md) hold, except where this file names another rule. `<path>`, the client default branch `<default>`, `<remote>`, `<owner>/<repo>`, and the fixed write form are those of `workspace-release.md` and [workspace flow](workspace-flow.md).

## Client set

- The client set: the quicks of the set with client commits (a full-SHA line in `## Client commits` of their `Q-###.md`), in the order given (D-04). Why: a quick with no client commit changed nothing in the client repo.
  - Two or more: the client release branch is `release/<slug>-<slug>…` (the client set's slugs, in the order given), for example `release/login-timeout-readme-typo` (D-01). It is derived from the set alone, with no stored name, and holds no ID. `release/*` is a client branch name that the guess of the client default branch accepts (`workspace-flow.md` `## Client branches`, D-15).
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

Before gate 2, the checks of `combined-release.md` `## Input` (what a stopped release left, then the resume test), the verb with the set, and the stops of `workspace-release.md` `## Gate 2` for the set (F-74: the ` exists` tag also with no client set, as AC-02 and the single release say), plus a quick of the client set whose `fix/<slug>` is gone and a ` blocked` client release branch: each stop named, no write in either repo, and no other release offered or run. The checks and the GitHub reads (each quick's client PR, never one of the client release branch, which does not exist yet): `plugin/references/release-combined-workspace.md` `## Invariants` (M-036).

- A client set of two or more quicks, with a GitHub remote, stops the combined release when the client repo allows only rebase merges; the user then releases each quick on its own (D-05).

## Conflicts

After the root trial merge, a client trial merge of the client set (D-03), by the method of `combined-release.md` `## Conflicts`, in the fixed write form, against the client default branch with no `fetch` before the yes; it adds only unreferenced objects. The one conflict question also names each client conflict; a drop removes the quick from both repos, and the verb runs again with the rest (F-23). The rules: `plugin/references/release-combined-workspace.md` `## Invariants`.

## Gate 2

One question: the root list of `combined-release.md` `## Gate 2`, plus the client items, each with its source or `none`: the client release branch and the merges into it, the client release PR and its merge method (a merge commit when allowed, else squash, D-05; the user can decline the client merge alone), one client version, changelog section, tag, and GitHub release, the close of each quick's client PR still open (D-06), and the initiative client sync. The items: `plugin/references/release-combined-workspace.md` `## Invariants`. No write in either repo before the yes, a client `fetch` included, or after a no.

## Order

After the yes: `plugin/references/release-combined-workspace.md` `## Order`, which replaces the order of `combined-release.md` (F-06, F-07). The client release commit is made on the client release branch before the root release commit, which records it and the client-merge answer in each quick of the client set (D-08); the client merge, tag, GitHub release, quick PR closes, and initiative client sync come after the root merge, and the root tag after the client tag. Why: the root tag comes after every live action, as in [workspace release](workspace-release.md) `## Order`.

- The client CI wait (D-07): the combined release's wait in the client repo, reading the workflows at the head in the safe read form, with each `gh` call `-R <owner>/<repo>`; a workflow path with a character other than a letter, a digit, `.`, `_`, `/`, or `-` stops the release (D-16). An `other` remote has no CI read. The single workspace release keeps its own wait (B-121).
- The merge-commit method with a client set of two or more quicks lands one merge commit of the client release branch on the client default branch; its history holds each `fix/<slug>` through its own merge commit, plus the one client release commit. Squash lands one squash commit (AC-04, D-14).

## Declined merge

A no to the client merge alone: the client release branch is pushed with its draft PR, the client default branch, tags, and quick PRs are unchanged, each record's client-merge row says `client merge declined`, the root release ends with its tag, and `roadmap.md` `## Manual actions` gets one row, under the ID of the first quick of the client set (D-08; `plugin/references/release-combined-workspace.md` `## Declined merge`).

## Resume

A stopped workspace combined release is found by the root resume test of `combined-release.md` `## Resume` (`status` row 3, no change to `status`), or when the set's quicks are `released` in the working tree and a record's client-merge `D-##` row, other than `client merge declined`, has no client tag yet (with no tag: the client release branch is still unmerged), also with `version_scheme: none` (F-03); with `version_scheme: none`, the stop itself names `/specstral:release <each ID>`. The resume reads the client state through refs, with no checkout, and switches the client repo only after the yes (F-04, F-73: a switch is a client write); the version and the tag come from the records; no second client release commit (`plugin/references/release-combined-workspace.md` `## Resume`).

A stop before the root release commit follows `workspace-release.md` `## Gate 2` and `## Resume` for the set (M-046): the stops on what is left in the client repo read the client release branch and the `fix/<slug>` of each quick of the client set, and the root release commit writes the missing `## Client commits` lines: a commit of a `fix/<slug>` in the record of its quick, a commit of the client release branch alone in the record of each quick of the client set. A client release branch with no commit of its own, which a stop at its first merge leaves, is used as the root one is (`combined-release.md` `## Resume`). Why: git refuses to create a branch that exists.

## Client text

The client release branch name holds only slugs. The client release PR title is the client release commit's subject, and its body the client changelog section; the close comment is `Released in <client release PR URL>`. No client text of the release (the branch name, the merge messages, the release commit, the PR, the tag, the changelog section, the GitHub release, the close comments) holds a Specstral ID (in any case, `q-001` too), `.specstral/` path, `Refs:` line, or the word Specstral. Why: the client's team reads them as its own work. Each body and note goes through a file in `.specstral/.local/tmp/`, written with the file tools.
