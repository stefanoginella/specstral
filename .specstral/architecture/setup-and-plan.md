# Setup and plan

## setup

`/specstral:setup [settings]`

Goal: configure Specstral for the project. Rerun to reconfigure. The rules of the command: `plugin/skills/setup/SKILL.md` `## Invariants`; the facts of a brownfield or big repo: `plugin/references/setup-facts.md` `## Invariants`; the hook, branch protection, and gate 2: `plugin/references/setup-host.md` `## Invariants` and `## Gate 2` (M-036). The contracts and their decisions:

- Prerequisites: Node ≥ 24 and git; `gh` when the remote is on GitHub. In a folder that is no git repo, setup runs `git init` with the default branch `main`.
- Greenfield: a short interview. Brownfield: facts from code and docs, confirmed by the user; setup writes `constitution.md` and `testing.md` (at least the test commands and the DoD), and can write `vision.md`, `architecture.md`, and `glossary.md`. It keeps the current project version as the start version, in `version_files`. Why: a quick needs the DoD and test commands before the first initiative is released.
- Code facts in a big repo: above 100k tokens of tracked text, read-only `explorer` agents (role `mechanical`) gather the code facts, and setup reads no code itself. Why: in a big repo the code fills the main context before the interview; an overcount only spawns agents that were not needed.
- Questions: batch 1 (the interview) and batch 2 (the fates and fixes), each by the long-question rule (`commands.md` `## Start, interview, and close routines`), each fact, doc, or line on its own line with its source (Q-024). Why: a list reads fast, and a paragraph hides a wrong fact. Batch 1 shows the defaulted settings, `default_rigor` and the `agents` roles, as one optional item. Why: a setting the user never sees is a setting the user cannot change.
- Settings text: the argument is settings text, a key and value or a plain sentence (`/specstral:setup set default_rigor to strict`), or the answers of a batch that setup wrote as text. A rerun with settings text changes only what it names and asks no batch-1 question; the repairs of each rerun still run, and ask only when they find something. Why: a reconfigure needs no full interview, and a rerun repairs, it does not reset.
- Brownfield doc fates, release history, and line fixes: [doc fates](doc-fates.md).
- Baseline offer (M-016 D-12): the summary of a brownfield setup, also of one whose workspace client repo has code, names `/specstral:review --baseline` as an optional step before `/specstral:plan`, with one line that a budget question comes before any lens or verifier agent, after two map agents (M-016 D-24); the `Next:` line stays `/specstral:plan`. Why: commands are user-only, and the user picks when to spend the agents.
- Workspace mode: [workspace mode](workspace.md) `## setup`.
- Default branch: the remote's default branch, else the current branch; setup stops and asks when the current branch is another.
- Writes `config.yaml`, the `AGENTS.md` managed block (`project-files.md` `## AGENTS.md managed block`), `CLAUDE.md` (`@AGENTS.md`), and the `.gitignore` entry for `.specstral/.local/`.
- Installs a self-contained `commit-msg` script in `.git/hooks/`, or beside a hook manager as `<git common dir>/hooks/specstral-commit-msg` with a manual action for the manager's config, which setup never edits; a refused write is a manual action. Why: hook files in the worktree are agent-writable code that runs on the host, and the hook is a backstop that the other files do not depend on.
- Proposes branch protection on the default branch (GitHub): a PR required with no review count, admins included, no force push, no deletion, no required status checks. Why: the agent uses the user's GitHub login, so a rule that admins skip does not stop it.
- Commits on the default branch; on a `specstral-setup` branch when the default branch is protected.
- Gate 2, before the commit: one list of the actions after it (the push, or the `specstral-setup` PR and its merge, then the protection), with one confirmation; each declined action is a manual action. Why: the user answers once.

## plan

`/specstral:plan`

Goal: a convergent plan for one initiative, split into milestones. The rules of the command: `plugin/skills/plan/SKILL.md` `## Invariants`; the interview: `plugin/references/interview.md` `## Invariants`; the roadmap match and the due rows: `plugin/references/roadmap-match.md` `## Invariants`; the explore: `plugin/references/explore.md` (M-036). The contracts and their decisions:

- Interview and research first (`commands.md` `## Start, interview, and close routines`), then the project files, then the milestone split as the last batch, with each milestone's type, rigor, and reasons; the split batch is asked also after "use your recommendations for the rest". The split is not a gate (no hash). Why: the split sets the next sessions, and it is the user's only view of the result before the commit.
- A new initiative: `specstral new I` after the first batch (and the explore proposal), then its branch (`git.md` `## Branching`) and its `plan.md`; all planning commits go on the initiative branch.
- Roadmap match (Q-010) and roadmap rows (M-031 D-01 to D-05, B-120): the first batch names each matching row of `roadmap.md`, on the default branch and the active initiative branch, and asks which ones the initiative takes; a row that the input names is taken with no question; with no input and no initiative in flight, the idea is the first initiative row of `## Next`. A taken row moves into `plan.md`, and the plan commit removes it, its `B-###` from the other rows, and a `Quick:` row with no ID left. Why: the user sets the scope, and a fact lives in one place.
- Due rows (M-027): the first batch also names each backlog row due by a date that has come or at a `done` milestone, and a plan that drops a full row names each row due at it. Why: `status` sends these rows to `plan`, and a dropped ID is retired, so a row due at it never shows again.
- Explore: proposed for a vague new idea, never forced, and never while an initiative is in flight. Why: `specstral new I` refuses in that state.
  - Its output: `R-###-explore-<slug>.md`, with a `## Readiness` table after its `## Summary`: problem, user, outcome, scope edge, constraints, direction, each `stated`, `inferable`, or `unknown`.
  - It commits once, at its end, on a branch named like the R file, in lowercase (`r-###-explore-<slug>`), from the default branch, with no initiative. The next `/specstral:plan` reads the R file, rebases the branch on the default branch, and renames it to the initiative branch; on an `r-###-` branch with no commit of its own yet, `plan` continues the explore (`commands.md` `## Conventions`). Why: the default branch can move during the explore, and the branch holds only local docs commits, so the rebase rewrites nothing pushed.
  - A feasibility or UX unknown in one milestone is a `spike` milestone, not an explore.
- Architecture topics: target, stack, structure, boundaries, data storage, access, environments, external services, background work, logs and monitoring: 10 `##` sections of `architecture.md` (`project-files.md` `## File jobs`), each decided by the user or `None: <reason>`; the summary lists the `None` topics. Why: an architecture choice that the session takes alone is a guess that each later session builds on.
- A non-negotiable or a sensitive path that the input does not state is a recommended option in a batch, never written alone; the split batch shows the reason of each rigor. Why: both bind every later milestone, and the user can change a rigor only when the user sees why.
- Writes or updates `vision.md`, `constitution.md`, `architecture.md`, `testing.md` (`acceptance-and-tests.md` `## Test design`), `roadmap.md`, and `glossary.md`, when they need content.
- Milestones: one full row per milestone in `## Milestones` of the initiative `plan.md` (`file-contracts.md` `## Frontmatter and section contracts`), no folders; the IDs from `specstral new M --in I-###`, at the end. The row order is the build order (`cli.md` `## CLI`): no new row above an index row, no renumbering; `plan` edits only full rows. A dropped full row is deleted with an initiative `D-##` that names its ID, which is retired, never reused. Why: an ID names one milestone for good. Type and rigor per milestone by `milestone-types.md`: a `guard` first when the project lacks guardrails, a `spike` before what depends on its unknown, a `design` before the first UI milestone.
- Initiative decisions: `I-###.D-##` in the initiative `plan.md`.
- An open question of a named milestone: a `- M-###: <question>` line in `## Open questions` of the initiative `plan.md`, which `specstral new M-###` moves into the milestone `spec.md` (`cli.md` `## CLI`); at the plan commit, no other line is left there.
- Too big (~8 milestones): split (`work-units.md` `## Units`).
- Applies the `Rule:` backlog rows for its own files and removes them (`commands.md` `## Start, interview, and close routines`).
