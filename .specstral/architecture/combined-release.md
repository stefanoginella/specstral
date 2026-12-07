# Combined release

`/specstral:release Q-### Q-### …` (M-024, I-005): two or more `done` quicks released together, with one gate 2, one version, one changelog section, one release PR, one tag, and one GitHub release. A bare D-## is a decision of M-024. The rules of `release-and-quick.md` `## release` hold, except where this file names another rule. One ID is the single release, unchanged.

## Input

- Two or more IDs, each a `done` quick on its own unmerged `q-###-` branch (I-005 D-02). The release reads each quick's `Q-###.md` on its branch through git, with no checkout.
- First, a set that is a stopped combined release goes to `## Resume`, before any check of this section.
- Refused whole before gate 2, with each reason named and nothing changed (no file, branch, commit, push, tag, or PR) (D-05): an unknown ID, an ID that is not a quick, a quick that is not `done`, an ID named twice, and git older than 2.38 (the refusal names the version it needs, D-06). In workspace mode, the client stops and the client side of the set: [workspace combined release](workspace-combined-release.md) (M-025). The refusal ends the command: it offers no other release and runs none, also when a reply comes. Why: the user named the set, so a silent change to it is a release the user did not ask for.
- It starts from the default branch: the start routine runs `status` with no ID, and its `git switch` stop does not apply. Why: the quicks live on several branches, and the release branch starts from the default branch.
- No ID, and a `Next:` line that names several quicks: the release shows that line and releases nothing. A line of a stopped combined release (`cli.md` row 3) is run as printed, with every ID; another line is run with the IDs the user chooses (D-03, I-005 D-04). Why: no release takes quicks that the user did not name, and a subset of a stopped set is no resume.

## Conflicts

- Before gate 2, a trial merge finds the conflicts with `git merge-tree --write-tree`, which writes no branch, file, or ref (D-02): each quick branch against the default branch head, then each pair of quick branches, the earlier one in the given order first (D-10). Each try against the default branch, clean or not (its conflict markers kept), becomes a commit (`git commit-tree`, no ref) with the default branch as its only parent, and a pair is tried between the commits of its two quicks: its merge base is the default branch, so it names only the lines that both quicks change (F-50, F-52: a plain pair try merges from the base of the two quicks, and no filter by file name tells a conflict with the default branch from a pair conflict in the same file). A conflict found at a later merge, which no pair shows (three quicks on the same lines), is a code conflict at its merge. Any other result of a try (an error, no tree) stops the release before gate 2, with the error shown.
- Each conflict names its files and its quicks: a conflict with the default branch names one quick; a pair names two. One question, before the gate-2 list, asks per conflict: resolve it at the merge (a code conflict, asked at its merge as today), or drop the quick (for a pair, the later one in the order given) (I-005 D-05).
- A dropped quick leaves the release: no merge, changelog entry, trailer, or ID in the branch name. It stays `done` on its unchanged branch, and a later release can take it. A drop that leaves one quick turns the release into that quick's single release. Why: the user confirms the real set, version, and changelog once, and a set of one needs no release branch.

## Gate 2

One question with the list of the single release, in its form and its text form (the fixed steps on one line, `Steps: <step> → <step> → … (no choice)`, never a list, named in words with their real values, no other roadmap row named, lettered choices only on the items with a choice, Q-026), for the final set:

- one version: the highest bump of the entries of all the quicks (`git.md` `## Versioning`; a `**Breaking:**` entry in a quick is a stop, as in a single release);
- one changelog section with one summary of the set and the entries of all the quicks, grouped by type (`git.md` `## Changelog`);
- the release branch `release-<quick IDs in lowercase, in the order given>`, for example `release-q-011-q-012`, also with `version_scheme: none` (D-01), and the merge of each quick branch into it, in the given order;
- the release PR and its merge with a merge commit (with a GitHub remote, else a local merge), the pushes, the tag, the GitHub release, and the project's routine deploy;
- each quick's open blockers and `Gate 3: live write:` blockers, each named with its quick, the backlog rows of the single release, and the roadmap rows that a quick may have closed (of `roadmap.md` on the default branch and on each quick branch, read through git) or took on the initiative branch only, each named with its quick (Q-026);
- the close of each quick PR that is still open after the release PR merges, with a comment that links the release PR (D-04);
- the merge of the default branch into the active initiative branch, when there is one;
- the delete of the release branch and of each merged quick branch (Q-025).

No file, branch, commit, push, tag, or PR changes before the yes, or after a no.

## Order

After the yes (I-005 D-03):

1. `git switch -c <release branch> <default branch>`, then `git merge --no-ff --no-edit <quick branch>` for each quick, in the given order. A conflict that the user chose to resolve is asked at its merge, as a code conflict; living `.specstral/` files keep both facts. With a remote: push the release branch; with a GitHub remote, open the release PR as a draft (its body from a file, below), so CI that runs on PRs runs; then wait for CI on that head (the CI wait below); red CI is a conflict of the quick branches, asked as in a single release.
2. The release commit on the release branch: the files of the single release commit, each quick's decided blockers, live-write rows, and `remove on <initiative branch> after the sync` row in its own `Q-###.md`, and `specstral set Q-### released` for each quick. The message: `chore: release v<version>` (`chore: release <YYYY-MM-DD>` with `version_scheme: none`), a body with the accepted blockers, and one `Refs: Q-###` trailer per quick, in the given order.
3. With a remote: push, and wait for CI on that head.
4. The release PR: with a GitHub remote, mark it ready, wait for CI on its head again (a workflow on `ready_for_review` starts now), and merge it with a merge commit (no admin bypass, no auto-merge), then update the local default branch; else `git switch <default branch>` and `git merge --no-ff --no-edit <release branch>`.
5. With a remote: push the default branch (a PR merge already did). The deploy and each live write with a yes, each once.
6. The annotated tag `v<version>` on the merge commit of the release branch, pushed with a remote, and the GitHub release with the changelog section as notes.
7. With a GitHub remote, each quick PR: read its state, and close each one that is still open with a comment that links the release PR (D-04). Why: GitHub marks a PR merged when its commits reach the base through another PR only for ready PRs, and the marking can lag.
8. The active initiative branch, when there is one: the default branch merged in, then the commit that removes the taken rows of the quicks' `remove on <initiative branch> after the sync` rows, with one `Refs:` trailer per quick whose row it removes, pushed with it, as after a single quick release (Q-026 F-06).
9. The release branch and each merged quick branch deleted, as the last step of a single release deletes its unit branch: a remote branch only when its head is in the default branch (Q-025). A dropped quick's branch stays.

The PR body and the release notes hold the changelog entries, whose code spans and any text from an issue must never reach a shell: they are written to a file in `.specstral/.local/tmp/` with the file tools (never a shell heredoc, M-025 F-61) and passed with `--body-file` and `--notes-file`, never as a shell argument. A CI wait, after each push and after the PR is marked ready, with a time limit (the single release uses it only after the PR is marked ready, Q-025 D-01): the workflows of `.github/workflows/` that the event starts on the head (their push or pull_request trigger, `types`, branch filters, and path filters) are waited for until each has a run newer than the event, then their checks until they finish; with none, there is no CI and the wait ends (F-49, F-53: gh reports no checks before GitHub registers a new run, returns at once on the finished draft checks after the PR is marked ready, and never reports a workflow that the event does not start). A CI wait that reaches its time limit stops the release, as red CI does, and `/specstral:release <each ID>` resumes it. Each CI wait of a release, also the plain wait for CI on a head after a push, shows in the chat the link of each run it waits for, as soon as the run is listed and before the wait ends, and the release summary names each of those links, also when the release stops on red CI or a wait's time limit. Why: the user can open a run while the release waits, and after it stops (Q-027).

The default branch has one merge commit of the release branch; its history holds each quick branch through its own merge commit, so the AC-test-first commits of each quick stay in history.

## Resume

- A combined release that stopped after the merges of step 1 (red CI on the merged head, a failed PR merge, or a stop before the tag): its release branch exists unmerged, or the default branch has its release commit (`chore: release v<version>`, a `Refs:` trailer per ID) and no tag `v<version>`; with `version_scheme: none`, only the release branch marks it. While the release branch is unmerged, on any branch (M-024 D-13), or on the default branch with that commit, `status` names `/specstral:release <each ID of the set>` (`cli.md` `## CLI`, row 3): from the release branch name before the release commit, and from the release commit's `Refs:` trailers after it (D-01).
- `/specstral:release <each ID>` then runs none of the checks of `## Input` but git 2.38, and no trial merge or conflict question (the conflicts were decided before the first yes); it switches to the release branch when it is not current, shows only the remaining steps as the gate-2 list (the live writes marked `may have run already`; the row removals of step 8 from the `remove on <initiative branch> after the sync` rows), asks once, and finishes the order above. It makes no second release commit when one exists.
- A stop before the release commit leaves no record of the first gate-2 answers: the resume list then holds every gate-2 item of the release commit again (the version, the changelog section, each blocker, each live write, the backlog rows, the roadmap rows that the quicks may have closed, and the taken rows that only the initiative branch holds (Q-026 F-03)) with the remaining steps, in its one question.
