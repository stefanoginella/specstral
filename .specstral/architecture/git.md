# Git and versioning

## Branching

- One mode in v0.1.0: `per-initiative`.
- Branch names:

  | Branch | Created by | Holds |
  |---|---|---|
  | `i-###-<slug>` | `plan` | planning artifacts, project-file changes, all milestone work |
  | `q-###-<slug>` | `quick` | one quick |
  | `r-###-<slug>` | an explore in `plan` | the explore result; rebased and renamed to the initiative branch by the next `plan` |
  | `specstral-setup` | `setup`, when the default branch is protected | the setup commit |
  | `release-q-###-q-###…` | a combined release (`release` with several quick IDs) | the merge of each quick branch, in the order given, and the one release commit; merged into the default branch through one PR ([combined release](combined-release.md), M-024 D-01) |

- Workspace mode: the client repo also gets `feat/<slug>` (an initiative) and `fix/<slug>` (a quick), from the client default branch ([workspace flow](workspace-flow.md) `## Client branches`).
- Unit branches start from the default branch. Their work reaches the default branch at release.
- The default branch gets commits only from `setup` (`setup-and-plan.md` `## setup`), the rows commit of a baseline review (neutral backlog rows only, [baseline flow](baseline-flow.md), M-016 D-23), the triage commit (`roadmap.md` alone, local, never pushed by the triage: [commands](commands.md) `## triage`, M-030 D-01, D-05), and through merges at release.
- The agent pushes unit branches and opens draft PRs by itself (when a remote exists), and waits for CI. Merges, pushes of the default branch, tags, releases, and deploys need the user (gate 2).
- The default branch stays releasable. Why: hotfix = quick + release never ships half an initiative.
- `specstral status` lists unmerged unit branches by name, and tells the user which branch to check out.

## Commits

- Full Conventional Commits. Header ≤72 characters. Body and footer lines ≤72 characters, except a line that is one token (a URL or a path) or one `git show <hash>:<path>` pointer (`doc-fates.md`). Why: a pointer that wraps cannot be copied.
- Scope = code area, never an ID. Trace with a trailer: `Refs: M-###.T-##`, `Refs: M-###.AC-##`, or `Refs: Q-###`.
- Cadence: one commit per step (Q-040). The AC-test commit first. Then the code, one commit per agent run: all the ACs of the run in a `lean` unit, one task or AC in a `strict` unit (Q-040 D-01, D-02). Then one commit per fix round (after a review, a failed check, red CI, or in `uat`), with all its fixes, their tests, and the user docs. The message names each AC, finding, check, or bug that the commit covers. No force push. Why: one commit per AC and per finding gave a history that is hard to read (29 of the 55 commits of one quick were its two fix rounds), and the message keeps the trace.
- Record cadence (Q-013, Q-040): a change in `.specstral/` (the unit record, and the project docs: `architecture.md`, its area files, `testing.md`, `glossary.md`) goes in the commit of the work that it describes; when an agent makes that commit, the change waits in the working tree. In a `feature` or `guard` unit, `lean` or `strict`, a commit of only `.specstral/` files comes only at the approval before the build, at a stop that waits for the user, and at the close. An approval in the middle of a run goes in the next work commit (Q-040 D-03). A run ends with no uncommitted change in `.specstral/`. The rule: `plugin/references/build-rules.md` `## Invariants` (`- Record commits`) (M-036). Why: these commits were about 1 in 3 of two projects, and the files are read from the working tree, so a change waits safely.
- Skip marker (Q-041): the close commit of `build`, `quick`, and `uat` has the line `[skip ci]` in its message body, and CI starts no run for it, when it changes only `.specstral/` files and CI passed on the last commit before it that has no marker (so also an acceptance with no fix, right after a skipped close of `build`, Q-041 D-03). A later commit that only corrects the record counts as a close commit too. Every other close commit has no marker: a file outside `.specstral/` changed, or that CI run is red, has no result, or does not exist. In workspace mode, only the commits and the CI of the root repo count. No other commit message, no PR title, and no PR body holds the marker or another skip string of GitHub (Q-041 D-01, D-02). The rule: `plugin/references/skip-marker.md` `## Invariants`; the CI wait of `release` on such a head: [release and quick](release-and-quick.md) `## release`. Why: the run would check code that CI passed a moment before (about 6 minutes per unit in this repo), and git and GitHub can copy a commit subject, a PR title, or a PR body into the merge commit, where a marker would stop CI on the default branch.
- Specstral commits autonomously on unit branches. Never `--no-verify`.
- Every `git log` read of the CLI runs with `-c log.showSignature=false`, in the root as in the client repo. Why: a signature check runs `gpg.program`, and its text comes before the `--format` output (Q-020).
- Client commits in workspace mode: no trailer and no Specstral ID, in the fixed git form; the unit record holds the trace ([workspace flow](workspace-flow.md) `## Commits`).
- The `commit-msg` hook (`setup-and-plan.md` `## setup`) checks the format and the length limits. It lets through the merge and revert messages that git writes.

## Versioning

- Schemes: `semver` (default) and `none`.
- `semver`:
  - Start at 0.1.0, or at the existing version of a brownfield project.
  - Pre-1.0: a major bump becomes a minor bump. This is a tool convention, not part of the SemVer spec. Going to 1.0 is the user's choice.
  - The bump comes from the unit's changelog entries, the highest one wins: breaking → major; `Added`, `Changed`, `Deprecated`, `Removed` → minor; `Fixed`, `Security` → patch. An initiative bumps at least minor.
  - Current version: the latest `v*` tag, else the brownfield version. The next version is the current version plus the bump. When there is neither (greenfield), the first release is 0.1.0, with no bump.
- `none`: for deploy-only projects. `release` deploys and writes a dated changelog heading. No tag.

## Changelog

- Format: Keep a Changelog 2.0.0 (the same format as 1.1.0).
- `CHANGELOG.md` lives in the project root. `release` writes it. Brownfield `setup` writes it once, with the old release history or a baseline line (`doc-fates.md` `## Release history`). Each release adds its section above the older ones.
- Each unit writes its entries at close in its record's frontmatter `changelog:` list (`file-contracts.md` `## Frontmatter and section contracts`): each milestone in its `report.md`, each quick in its `Q-###.md`. One item per entry: `"<Type>: <one line>"`. Type is one of `Added`, `Changed`, `Deprecated`, `Removed`, `Fixed`, `Security`. A breaking entry starts its text with `**Breaking:**`.
- A release section starts with a summary under its version heading, above its type lists: one sentence for a small release, up to two short paragraphs for a big one. `release` writes it from the unit's record (an initiative's `plan.md` `## Summary`, each quick's goal); it says what the version is about and does not repeat the entries. Why: a reader sees what a version is about before its lists (Q-016).
- A section entry is one line of at most 30 words about one user-visible effect, and a type list holds at most 12 entries: `release` shortens a longer record entry and merges related ones, and the detail stays in the user docs. Why: long lists of long entries are a wall of text (Q-016).
- The gate-2 list and the GitHub release notes show the section with its summary. In workspace mode, the client changelog keeps the client repo's own form (`workspace-release.md`).
- No release tools (release-please, changesets, semantic-release). Why: Specstral derives bumps from units, not from commits.
