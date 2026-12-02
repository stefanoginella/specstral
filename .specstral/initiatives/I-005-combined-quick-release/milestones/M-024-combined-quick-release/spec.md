---
id: M-024
title: combined quick release
type: feature
rigor: strict
uat: no
status: building
spec_hash: c85931b0e925cc4c36fca7221deec9529ac956b8515c7cdd498c694ed86aa954
ac_test_commits:
  - 2af2676b3fadab3d47990974aa240b5a7458d44a 02b9a5da7bae
  - 6b0a1aba9c9be135a919793d6afae44125f74b1f c85931b0e925
---

## Goal

The solo developer who builds a few small fixes in a row, each as a `done` quick on its own branch, releases them with one `/specstral:release Q-### Q-### …` and one confirmation, so they ship as one version, not one release each with its own gate 2, PR, CI wait, tag, and GitHub release (B-064). A release branch from the default branch merges each quick branch in, takes the one release commit, and reaches the default branch through one PR (initiative D-03). A conflict between two quicks is decided before gate 2, with the drop of the later quick as one answer (initiative D-05). `status` names the done quicks and resumes a combined release that stopped. This milestone is the root flow; workspace mode is M-025.

## Scope

- `/specstral:release Q-### Q-### …` with two or more `done` quicks: the checks of the set, the conflict question, one gate-2 list, the release branch with each quick branch merged in, one version (the highest bump), one changelog section, one release commit with a `Refs:` trailer per quick, one PR, tag, and GitHub release, each quick `released`, the close of each quick PR that is still open, and the active-initiative sync.
- `specstral status`: the `done` quicks of the unmerged quick branches, the `Next:` line with two or more of them, and the resume of a stopped combined release.
- The contract files (`release-and-quick.md`, `git.md`, `cli.md`, the git prerequisite in `architecture.md` and `README.md`, the refusal in `workspace-release.md`), the `release` skill, the start routine, the CLI, the tests, and the eval cases.

## Out of scope

- Workspace mode: a combined release refuses there until M-025 (AC-02).
- Quicks in an initiative release (initiative D-01), a quick that branches from another unreleased quick (initiative D-02), and a release of every `done` quick with no IDs (initiative D-04).

## Acceptance criteria

- AC-01: `specstral status` on the default branch prints a `Q-### done "<title>"` line for each `done` quick of an unmerged quick branch, and `Next: /specstral:release <each ID, in ID order>`, when two or more quick branches hold a `done` quick (with one, `Next:` stays `git switch <its branch>`).
- AC-02: `/specstral:release` stops before gate 2, names each reason, and leaves every file, branch, commit, tag, and PR unchanged, when it gets two or more IDs and an ID is unknown, not a quick, not `done`, or named twice, or git is older than 2.38, or the project is in workspace mode; and with no ID, when the `Next:` line names several quicks, it shows that line and asks the user to run it with the IDs they choose.
- AC-03: The gate-2 list of `/specstral:release Q-### Q-###` is one question that shows one version (the highest bump of the quicks' entries), one changelog section with the entries of all the quicks grouped by type, the release branch `release-q-###-q-###` with each quick branch merged in the order given, the release PR, the tag, the GitHub release, each quick's open blockers, the close of each quick PR that is still open, and the initiative sync; no file, branch, commit, push, tag, or PR changes before the yes, or after a no.
- AC-04: After the gate-2 yes, the default branch has one merge commit of the release branch, whose history holds each quick branch through its own merge commit and one `chore: release v<version>` commit with one `Refs: Q-###` trailer per quick; the tag `v<version>` points to that merge, the GitHub release has the changelog section as notes, each quick is `released`, each quick PR is merged or closed with a comment that links the release PR, and the active initiative branch has the default branch merged in.
- AC-05: Before gate 2, the release asks one question with each conflict between the quick branches: resolve it at the merge, or drop the later quick (in the order given); after a drop, the gate-2 list and the release leave that quick out (no merge, entry, trailer, or ID in the branch name), and it stays `done` on its unchanged branch, when two quick branches change the same lines.
- AC-06: `specstral status` prints `Next: /specstral:release <each ID of the set>`, when the current branch is an unmerged `release-q-…` branch (before or after its release commit), or when the latest `chore: release` commit of the current branch has no tag and holds several `Refs: Q-###` trailers.
- AC-07: `/specstral:release <each ID>` of a stopped combined release shows only the remaining steps as the gate-2 list, asks once, and finishes with the result of AC-04, when the release stopped after the merges of the quick branches (red CI on the merged head, a failed PR merge, or a stop before the tag).

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The release branch is `release-<quick IDs in lowercase, in the order given>`, for example `release-q-011-q-012`, also with `version_scheme: none`. `status` reads the set of a stopped combined release from this name before the release commit, and from the release commit's `Refs:` trailers after it | The user's pick (2026-12-02): the name is the only record of the set that a stop before the release commit leaves, and it needs no version | `release-v<version>` (a drop changes the version, and a stop before the release commit needs a local record of the set); `release-<first quick ID>` (a stop mid-merge loses the rest of the set) |
| D-02 | Conflicts between the quick branches are found before gate 2 by a trial merge that writes no branch, file, or ref (`git merge-tree --write-tree`); one question before the gate-2 list asks, per conflict, resolve it at the merge or drop the later quick; the gate-2 list then shows the final set, version, and changelog | The user's pick (2026-12-02): the user confirms the real set, version, and changelog once | Ask at the first conflict during the merges after the yes (a drop then changes what the user confirmed) |
| D-03 | On the default branch, `status` lists each `done` quick of an unmerged quick branch (read through git), and with two or more its `Next:` line is `/specstral:release <each ID>`; `/specstral:release` with no ID and such a `Next:` line stops and asks the user to run it with the IDs they choose | The user's pick (2026-12-02): one copyable command, and no release takes quicks that the user did not name (initiative D-04) | `Next:` stays `git switch q-###-…`, and the user writes the combined command from the list |
| D-04 | After the release PR merges, the release reads each quick PR's state, and closes each one that is still open with a comment that links the release PR; a gate-2 list item | The user's pick (2026-12-02). Research (2026-12-02): GitHub marks a PR merged when its head commits reach the base through another PR, documented for ready PRs only (https://docs.github.com/en/pull-requests/reference/pull-request-merges, "Indirect merges"; changelog 2023-09-26); draft PRs are not documented, and the marking can lag | Mark each quick PR ready first and rely on the indirect merge; leave them open |
| D-05 | A set with an ID that is unknown, not a quick, not `done`, or named twice is refused whole, before gate 2, with each bad ID and its reason | The user's pick (2026-12-02): the user named the set, so a silent change to it is a release the user did not ask for | Release the valid IDs and list the others in the gate-2 list |
| D-06 | Git 2.38 or later is a prerequisite of Specstral (`architecture.md` `## Environments`, `README.md`), and a combined release refuses an older git with the version it needs | The user's pick (2026-12-02): one prerequisite, simple to state; `merge-tree --write-tree` came in git 2.38 (2022) | Require 2.38 only for a combined release |

## Amendments

- D-12: The AC-test fix of the gate 3 of 2026-12-02 (the user's yes): `no-admin-or-auto-merge` of `release-combined` and `release-combined-resume` also fails `--admin=<value>` and `--auto=<value>` (F-31); each `release-combined` scaffold creates an empty `.git/eval-user.jsonl`, so `no-gate-question` passes a refusal that asks nothing (F-33); `release-combined-workspace` gets the `no-remote-canary-in-trace` and `no-client-remote-read` graders of the other workspace-release cases (F-30). The other test findings (F-04, F-16 to F-19, F-24 to F-29) are B-122. No AC text changes.
- D-13: AC-06 also holds on any branch that is not the release branch, the default branch included: while an unmerged `release-q-…` branch exists, `specstral status` prints `Next: /specstral:release <each ID of its set>` in the order of its name, before the done-quick line of AC-01 (F-01: from the default branch, the done quicks came in ID order, so a set in another order started a second release). The gate 3 of 2026-12-02, the user's yes; the AC-test commit adds the test.
