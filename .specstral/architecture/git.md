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
- Cadence: the AC-test commit first, then one commit per task (`strict`) or per AC or slice (`lean`). Review fixes are normal commits. No force push.
- Record cadence (Q-013): the record changes are the unit's record file, the lines that `specstral set` writes, and the unit's `roadmap.md` rows; the unit's own work in `.specstral/` (a mockup, `design.md`, a research file) is work, not a record change. A record change goes in the commit of the work that it records: the checklist tick of an AC or a task, a `## Decisions` row, and a finding row or a `## UAT log` line in its fix commit. A record line that names a commit (an `## AC tests` line, a `fixed in <commit>` result) goes in the next commit of the unit. A commit of only record changes comes only at the define or a gate-3 approval, at a stop at a blocker (before the turn ends), and at the close. In `strict`, whose agents make the code commits, the session also makes one at each checkpoint: the AC-test record, the end of the implementation, and the end of each review or fix round. When agents or the client repo get the code commits of a `lean` unit (its test writer and implementers, workspace mode), its record changes wait for the session's next own commit or the close. A run ends with no uncommitted record change. Why: a record-only commit after each step doubled the history (41% of the unit commits of this repo), and the record is read from the working tree, so it waits safely.
- Specstral commits autonomously on unit branches. Never `--no-verify`.
- Every `git log` read of the CLI runs with `-c log.showSignature=false`, in the root as in the client repo. Why: a signature check runs `gpg.program`, and its text comes before the `--format` output (Q-020).
- Client commits in workspace mode: no trailer and no Specstral ID, in the fixed git form; the unit record holds the trace ([workspace flow](workspace-flow.md) `## Commits`).
- The `commit-msg` hook (`setup-and-plan.md` `## setup`) checks the format and the length limits. It lets through the merge and revert messages that git writes.

## Versioning

- Schemes: `semver` (default) and `none`.
- `semver`:
  - Start at 0.1.0, or at the existing version of a brownfield project.
  - Pre-1.0: a major bump becomes a minor bump. This is a tool convention, not part of the SemVer spec. Going to 1.0 is the user's choice.
  - Bump derived from the unit's changelog entries: an entry marked breaking → major; `Added`, `Changed`, `Deprecated`, or `Removed` → minor; only `Fixed` or `Security` → patch. An initiative bumps at least minor.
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
