# Combined release

`/specstral:release Q-### Q-### …` (M-024, I-005): one release of two or more `done` quicks, with one each of gate 2, version, changelog section, release PR, tag, and GitHub release. A bare D-## is a decision of M-024. The rules of `release-and-quick.md` `## release` hold, except where this file names another rule. One ID is the single release, unchanged. The rules of the command: `plugin/references/release-combined.md` `## Invariants`, `## Order`, and `## Resume` (M-036).

## Input

- Two or more IDs, each a `done` quick on its own unmerged `q-###-` branch (I-005 D-02), each read on its branch through git, with no checkout. Why: the quicks live on several branches, and a no leaves the current branch as it was.
- What a stopped release left is settled first (`## Resume`, M-046); then a set that is a stopped combined release goes to `## Resume`. Why: its quicks are `released`, so the set checks would refuse the set that the user must finish.
- Refused whole before gate 2, with each reason named and nothing changed (D-05): an unknown ID, an ID that is not a quick, a quick that is not `done`, an ID named twice, and git older than 2.38 (D-06). In workspace mode, the client stops: [workspace combined release](workspace-combined-release.md) (M-025). The refusal ends the command, with no other release offered or run. Why: the user named the set, so a silent change to it is a release the user did not ask for.
- It runs from the current branch, and switches nothing before the yes.
- No ID, and a `Next:` line that names several quicks: the IDs of that line, in its order, are the set; a stopped combined release (`cli.md` row 3) resumes, and another line (rows 8 and 9) runs as if its IDs were given, with no set question before gate 2 (Q-033 D-01). Why: the user still chooses the set at gate 2, which names each quick, so a set question would ask twice; and a subset of a stopped set is no resume.

## Conflicts

- Before gate 2, a trial merge finds the conflicts with `git merge-tree --write-tree`, which writes no branch, file, or ref (D-02): each quick against the default branch, then each pair of quicks, tried between the commits of their tries against the default branch (D-10, F-50, F-52). Why: the user decides each conflict before gate 2, and a pair try from a common base names only the lines that both quicks change.
- One question, before the gate-2 list, asks per conflict: resolve it at the merge, or drop the quick (for a pair, the later one in the order given) (I-005 D-05).
- A dropped quick leaves the release and stays `done` on its unchanged branch; a drop that leaves one quick turns the release into its single release. Why: the user confirms the real set, version, and changelog once, and a set of one needs no release branch.

## Gate 2

The list of the single release, in its form (M-028 D-04, Q-026), for the final set: one version (the highest bump of all the quicks, `git.md` `## Versioning`), one changelog section (`git.md` `## Changelog`), the release branch `release-<quick IDs in lowercase, in the order given>`, for example `release-q-011-q-012`, also with `version_scheme: none` (D-01), the release PR, the accepted changes (`release-and-quick.md` `## release`), blockers, live writes, and roadmap rows of each quick named with its quick (M-028 D-01, D-03, D-05, M-033 D-01, D-03, D-04, Q-026), the new backlog rows of each quick under that quick, in the order of the set, each quick with its own groups and against the merge base of its own branch (M-045 D-07; `plugin/references/release-order.md` `## New backlog rows`), the close of each quick PR still open (D-04), the initiative sync, and the branch deletes (Q-025). No file, branch, commit, push, tag, or PR changes before the yes, or after a no.

## Order

After the yes (I-005 D-03): the release branch from the default branch takes the merge of each quick branch and one release commit, with one `Refs: Q-###` trailer per quick, and reaches the default branch through one release PR, merged with a merge commit (no admin bypass, no auto-merge); then the tag, the quick PR closes (D-04), the initiative sync (Q-026 F-06), and the branch deletes (Q-025). The default branch has one merge commit of the release branch; its history holds each quick branch through its own merge commit, so the AC-test-first commits of each quick stay in history.

- A CI wait runs after each push and after the PR is marked ready (the single release only after ready, Q-025 D-01), by `plugin/references/release-order.md` `## CI wait` (F-49, F-53, Q-027).
- The PR body and the release notes go through a file in `.specstral/.local/tmp/`, written with the file tools (M-025 F-61). Why: the changelog's code spans and any issue text must never reach a shell.
- A quick PR still open after the release PR merges is closed with a comment that links the release PR. Why: GitHub marks a PR merged through another PR only for ready PRs, and the marking can lag.

## Resume

- A combined release that stopped after the first merge of step 1: its release branch exists unmerged, on any branch (M-024 D-13), or the default branch has its release commit (`chore: release v<version>`, a `Refs:` trailer per ID) and no tag `v<version>`; with `version_scheme: none`, only the release branch marks it. `status` names `/specstral:release <each ID of the set>` (`cli.md` `## CLI`, row 3): from the release branch name before the release commit, and from its `Refs:` trailers after it (D-01).
- A combined release that stopped before its release commit meets the questions and stops of `release-and-quick.md` `## release` for the release branch and for each quick of the set, before any switch of branch, and each command to run again names every ID of the set (M-046). Why: a switch with an open merge or with uncommitted files fails or carries them to another branch, and a command with one ID leaves the rest of the set.
- A stop at the first merge of step 1 leaves a release branch with no commit of its own, which marks no resume: the set checks and the whole list run again, and step 1 uses that branch, brought to the head of the default branch, in place of a new one (M-046.AC-10). Why: git refuses to create a branch that exists, and a branch with no commit of its own holds nothing to lose.
- The resume checks only git 2.38, runs no trial merge or conflict question, shows the accepted changes and the remaining steps as the gate-2 list, asks once, and makes no second release commit. A stop before the release commit asks every gate-2 item of that commit again, the new backlog rows included (M-028, M-033, M-045, Q-026 F-03). Why: the conflicts were decided before the first yes, the first answers have no record before the release commit, and the CLI has no transition back from `released`.
