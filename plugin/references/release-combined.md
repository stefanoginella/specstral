# Release combined rules

The rules of `release` with two or more IDs (`/specstral:release Q-### Q-### …`): two or more `done` quicks released together, with one gate 2, one version, one changelog section, one release PR, one tag, and one GitHub release. The release skill reads this file only when it gets two or more IDs; with one ID, no rule of this file applies. The rules of the release skill hold, except where this file names another rule. Below, `<default>` is the default branch, the set is the IDs in the order given, and the release branch is `release-<the IDs of the set in lowercase, in that order>`, for example `release-q-011-q-012`, also with `version_scheme: none`.

## Goal

The quicks of the set ship as one version: a release branch from the default branch takes the merge of each quick branch and the one release commit, and reaches the default branch through one PR. The readers are the user, who answers one conflict question when there is a conflict and one gate-2 list for the final set, and the project's users, who read one changelog section. Failure modes to avoid: a write before the set checks pass or before the yes (the trial merge writes no branch, ref, or file, and switches nothing); a quick in the release that the user did not name, or a named one left out without the user's drop; a second question after the yes, except a code conflict at its merge; `--admin` or `--auto` on the PR merge; a tag before the PR merge; a quick PR left open after the release; a second release commit on a resume.

## Invariants

- The start routine runs `specstral status` with no ID, and its `git switch` stop does not apply: the release starts from the default branch. Why: `status <ID>` reads only a unit of the working tree, and the quicks live on their own branches.
- A set whose release branch exists unmerged, or whose release commit (a `Refs:` trailer per ID) is on `<default>` with no tag, is a resume: `## Resume`.
- The set checks, before any other step and any question: each ID a quick (an `I-###` or `M-###` is not a quick); each quick known (a `Q-###.md` on `<default>` or on a `q-###-` branch); each quick `done` on its own unmerged `q-###-` branch (`git branch --no-merged <default>`; any other state, `released` included, is named); no ID named twice; git 2.38 or later (`git --version`); and no `workspace:` key in `.specstral/config.yaml` (a combined release in workspace mode comes later: release each quick on its own, `/specstral:release Q-###` for each). Run every check, then name each failure with its ID and reason (for git, the version it needs: 2.38), change nothing, and stop. Why: the user named the set, so a silent change to it is a release that the user did not ask for.
- Read each quick on its branch through git, with no checkout or switch: `git ls-tree -r --name-only <branch> -- .specstral/quick` for its path, `git show <branch>:<path>` for its state, `changelog:` entries, `## Blockers`, and decisions. Why: the quicks live on several branches, and a refused set or a no leaves the current branch as it was.
- The trial merge, after the set checks and before the first question: start from the head of `<default>`; for each quick in the order given, `git merge-tree --write-tree --name-only <commit> <quick branch>`; a clean result (exit 0, the tree on line 1) gives the next `<commit>` through `git commit-tree <tree> -p <commit> -p <quick branch> -m trial`, so each later quick is tried against the earlier ones. Exit 1 is a conflict: the lines after the tree name its files, and its earlier quick is the one whose branch changes them (`git diff --name-only <default>...<branch>`); the chain goes on from the last clean `<commit>`. Why: it writes only unreferenced objects, so the user can decide each conflict before gate 2.
- The conflict question, only with a conflict: one question before the gate-2 list, with one item per conflict (its files and its two quicks) and two choices: resolve it at the merge (a code conflict, asked at its merge after the yes), or drop the later quick (in the order given). Why: the user then confirms the real set, version, and changelog once.
- A dropped quick leaves the release: no merge, changelog entry, trailer, PR close, or ID in the branch name. It stays `done` on its unchanged branch, with its PR as it is, and a later release can take it. A drop that leaves one quick turns the release into that quick's single release by the release skill, from its own branch and PR (after the yes, `git switch <its branch>` first). Why: a set of one needs no release branch.
- Gate 2: the list of the release skill, for the final set, in one question:
  - one version: the highest bump of the entries of all the quicks (a `**Breaking:**` entry is the stop of the release skill);
  - one changelog section with the entries of all the quicks, grouped by type;
  - the release branch, by its name, from `<default>`, and the merge of each quick branch into it, in the order given;
  - the release PR and its merge with a merge commit (with a GitHub remote; else a local merge), the pushes, the tag, the GitHub release, and the deploy;
  - each quick's open blockers and `Gate 3: live write:` blockers, each named with its quick, and the backlog rows of the release skill;
  - the close of each quick PR that is still open after the release PR merges, with a comment that links the release PR;
  - the merge of `<default>` into the active initiative branch, when there is one.

## Order

After the yes, this order replaces the order of the release skill:

1. `git switch -c <release branch> <default>`, then `git merge --no-ff --no-edit <quick branch>` for each quick, in the order given. A conflict that the user chose to resolve is asked at its merge, as a code conflict; living `.specstral/` files keep both facts. With a remote: push the release branch, and wait for CI on that head; red CI is a conflict of the quick branches, asked as in step 1 of the release skill.
2. The release commit on the release branch: the files of step 2 of the release skill, each quick's decided blockers and live-write rows in its own `Q-###.md`, and `specstral set <ID> released` for each quick. The message: `chore: release v<version>` (`chore: release <YYYY-MM-DD>` with `version_scheme: none`), a body with the accepted blockers, each with its quick, and one `Refs: Q-###` trailer per quick, in the order given.
3. With a remote: push, and wait for CI.
4. With a GitHub remote: `gh pr create --base <default> --head <release branch>`, with the changelog section in the body; `gh pr ready` when it is a draft; `gh pr merge <release branch> --merge`, never with `--admin` or `--auto`, also when gh's refusal suggests them; then update the local `<default>` (`git switch <default>`, `git pull --ff-only`). Without one: `git switch <default>`, `git merge --no-ff --no-edit <release branch>`.
5. Step 5 of the release skill: the push of `<default>` (a PR merge already did), the deploy, and each live write with a yes, each once.
6. Step 6 of the release skill: the annotated tag on the merge commit of the release branch (the PR's `mergeCommit`, else the local merge), its push, and the GitHub release with the changelog section as notes.
7. With a GitHub remote, each quick PR: `gh pr view <quick branch> --json number,state`, and `gh pr close <n> --comment "Released in <release PR URL>"` for each one still `OPEN`. Why: GitHub marks a PR merged when its commits reach the base through another PR only for a ready PR, and the marking can lag.
8. Step 7 of the release skill: the active initiative branch gets `<default>` merged in.

Why: the default branch is untouched until the PR merge, its history holds each quick branch through its own merge commit, and the tag comes after every live action.

## Resume

A combined release that stopped after the merges of step 1 (red CI on the merged head, a failed PR merge, or a stop before the tag): the release branch is unmerged, or `<default>` has its release commit and no tag. `specstral status` names `/specstral:release <each ID of the set>`. Then:

- Skip the `done` and branch checks (the quicks can be `released` on the release branch); the other set checks run. `git switch <release branch>` when it is unmerged and not current.
- Show only the steps still to do as the gate-2 list: the merges of the quick branches that the release branch lacks; the release commit, unless the release branch or `<default>` holds one with a `Refs:` trailer per quick (then its version is the release's); the pushes whose head the remote lacks; the PR steps that are not done (`gh pr view <release branch> --json number,state,isDraft,mergeCommit`); the deploy and the `live write after the merge` rows of the records, each marked `may have run already`; the tag, unless it exists; the GitHub release, unless `gh release view` finds it; the quick PR closes; and the initiative sync, unless `<default>` is an ancestor of the initiative branch.
- Ask once, and go on in the order above. Make no second release commit. Why: the CLI has no transition back from `released`.

## Done when

- A refused set: each failure named with its ID, and no file, branch, commit, push, tag, or PR changed.
- With the yes: `<default>` has one merge commit of the release branch, whose history holds each quick branch through its own merge commit and the one release commit with a `Refs:` trailer per quick; the tag points to that merge; each quick is `released`; each quick PR is merged, or closed with a comment that links the release PR; the active initiative branch has `<default>` merged in; the current branch is `<default>`.
- A dropped quick: `done` on its unchanged branch.
- Without a yes: no file, state, branch, push, tag, or PR changed.
