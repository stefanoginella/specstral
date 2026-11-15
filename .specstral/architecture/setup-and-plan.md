# Setup and plan

## setup

`/specstral:setup`

Goal: configure Specstral for the project. Rerun to reconfigure.

- Checks the prerequisites: Node ≥ 24 and git; `gh` when the remote is on GitHub.
- Greenfield: a short interview. If the folder is not a git repo, setup runs `git init` with the default branch `main`.
- Brownfield: gets facts from code and docs, then interviews the user to confirm them and to learn what code cannot show. Writes `constitution.md` and `testing.md` (at least the test commands and the DoD), and can write `vision.md`, `architecture.md`, and `glossary.md`, from these facts. Uses the current project version as the start version, and lists the files that hold it in `version_files`. Why: a quick needs the DoD and test commands before the first initiative is released.
- Brownfield doc fates: each old doc gets one owner or leaves. After the facts are confirmed, setup lists each doc that it read, with a proposed fate, in one question. The docs: the Markdown and text docs and the design files of the repo, except the Specstral files, `AGENTS.md`, `CLAUDE.md`, `CHANGELOG.md`, `LICENSE*`, and dependency folders. A doc that git does not track, or that has uncommitted changes, stays in this run and does not go into `kept_docs`; the question and the summary name it. Why: no commit holds its current text. Setup changes or deletes a doc only after the user's yes. Why: the docs belong to the user, and an old doc that disagrees with `.specstral/` is a contradiction (`principles.md` `## Artifacts and context`).
  - User doc (README, guides): stays; build keeps it true (`define-build-uat.md` `## build`).
  - Research with lasting value: becomes an `R-###` file, whose sources name the old doc (`git show <commit>:<path>`); the old doc is deleted.
  - Facts that are still true: go into the `.specstral/` files (an area file for a long topic, `project-files.md` `## File jobs`); the old doc is deleted.
  - Record (an old plan or log): stays with the top line `Record of <date>. Not current.` (the date of its last commit), or is deleted.
  - Design files: stay as the input of the first design milestone (`milestone-types.md`); a backlog row names them.
  - No fate keeps a second copy of a fact. An ID in an old doc that has the form of a Specstral ID (`M-###`) does not go into `.specstral/`. Why: `check` reads it as a reference.
  - When each doc stays as it is (user docs, design files), setup asks nothing; the summary lists the docs.
  - The setup commit body lists each deleted doc with `git show <commit>:<path>` (the last commit that holds it). Links to a deleted doc in the other files (also `CLAUDE.md` and `AGENTS.md` outside the managed block) are removed or point to its `R-###` file, in the same commit; the fate question names each one. Why: a user doc must not link to a missing file.
  - `kept_docs` in `config.yaml` lists each committed doc that stays. A rerun asks only about the docs that are not in it, and removes the paths that no longer exist. Why: a rerun repairs; it does not ask again about a doc the user kept.
- Default branch: the remote's default branch, else the current branch. The interview confirms it in a brownfield repo. When the current branch is not the default branch, setup stops and asks.
- Writes `config.yaml`, the `AGENTS.md` managed block (`project-files.md` `## AGENTS.md managed block`), `CLAUDE.md` (`@AGENTS.md`), and the `.gitignore` entry for `.specstral/.local/`.
- Installs a self-contained `commit-msg` script in `.git/hooks/`. Why: hook files in the worktree are agent-writable code that runs on the host.
  - With a hook manager (`core.hooksPath` is set, or a `commit-msg` hook exists that is not Specstral's): setup copies the script to `<git common dir>/hooks/specstral-commit-msg`, and records a manual action with the exact line that the manager's `commit-msg` config must call. It never edits the manager's config. Why: that config belongs to the user and its tool.
  - When setup cannot write the hook (the host refuses the write, or `.git/` is read-only), it continues and records a manual action with the exact host command: the copy and `chmod` command, or "rerun `/specstral:setup` on the host". Why: the hook is a backstop; the other setup files do not depend on it.
- Proposes branch protection on the default branch (GitHub, with `gh`): a PR is required (no review count), admins included, no force push, no deletion, no required status checks. Why: the agent uses the user's GitHub login, so a rule that admins skip does not stop it. If setup cannot set it, it records a manual action.
- Commits on the default branch (the first commit, in a new repo); on a `specstral-setup` branch when the default branch is protected.
- Gate 2, before the commit: one list of the actions after it, with one confirmation, run in this order on yes:
  1. With a remote: the push of the default branch; or, when it is protected, the push of `specstral-setup`, its PR, the PR merge with a merge commit, and the update of the local default branch.
  2. Branch protection, when the user said yes. Why: GitHub protects only a branch that it has.
  - Each declined action is a manual action in the setup commit. An action that fails: the summary gives its exact command; a failed protection also adds its manual action in a second commit on the default branch, pushed under the same yes. Why: the user answers once, and the pushed branch gets its protection in the same run.

## plan

`/specstral:plan`

Goal: a convergent plan for one initiative, split into milestones.

- Interview + research (`commands.md` `## Start, interview, and close routines`). Research prior art when it helps, especially for the first initiative. Order: the interview and research first (the initiative, then the facts of the project files), then the project files, then the milestone split as the last batch: each milestone with its type, rigor, and reasons, the recommended split first. The split batch is asked also after "use your recommendations for the rest". The user can change the split before the commit; it is not a gate (no hash). Why: the split sets the next sessions, and it is the user's only view of the result before the commit.
- A new initiative: `specstral new I` comes after the first batch (and the explore proposal), so the answers have a draft to go into. On an explore branch, the rebase, `specstral new I`, and the rename come first.
- When the idea for a new initiative is too vague to plan, `plan` proposes an explore session. The user can ask for an explore or skip it at any time. While an initiative is in flight (`active`, or an unmerged `i-*` branch), there is no explore: a new idea is a `roadmap.md` row. Why: `specstral new I` refuses in that state, so the explore could not continue.
  - Explore output: `R-###-explore-<slug>.md`. After its `## Summary`, a `## Readiness` table: problem, user, outcome, scope edge, constraints, direction, each stated, inferable, or unknown. Example signal for "too vague": after one question batch, 2+ rows are unknown, or 2+ directions are still open.
  - The explore session commits on a branch named like the R file, in lowercase (`r-###-explore-<slug>`), from the default branch, and creates no initiative. It commits once, at its end. The next command is `/specstral:plan`, which reads the R file, rebases the branch on the default branch, and renames it to the initiative branch. On an `r-###-` branch with no commit of its own yet, `plan` continues the explore instead (`commands.md` `## Conventions`). Why: the default branch can move during the explore (a released quick); the branch holds only local docs commits, so the rebase rewrites nothing pushed.
  - A feasibility or UX unknown in one milestone is a `spike` milestone, not an explore.
- Creates the initiative (`specstral new I`), its branch (`git.md` `## Branching`), and the initiative `plan.md`. All planning commits go on the initiative branch.
- Architecture topics: target (a private tool, an open-source project, a SaaS, a company app), stack, structure and boundaries, data storage, access (auth), environments (hosting and deploy), external services (integrations), background work (sync or async: jobs, schedules, queues), logs and monitoring. Each topic is a `##` section of `architecture.md` (`project-files.md` `## File jobs`); structure and boundaries are 2 sections, so the file has 10 topic sections. For each topic that `architecture.md` does not answer, or that this initiative changes, the user decides in the interview, or the session writes `None: <reason>` when the input shows that it does not apply. The summary lists the `None` topics. Why: an architecture choice that the session takes alone is a guess that each later session builds on.
- A non-negotiable or a sensitive path that the input does not state is a recommended option in an interview batch, never written alone. The split batch shows the reason of each rigor: the sensitive path, or the risk rows with their P and I (the highest ones when none reaches 6). Why: both bind every later milestone, and the user can change a rigor only when the user sees why.
- Writes or updates `vision.md`, `constitution.md` (non-negotiables, DoD, sensitive paths), `architecture.md`, `testing.md` (project test design and the risk table, `acceptance-and-tests.md` `## Test design`), `roadmap.md`, and `glossary.md`, when they need content.
- Splits the initiative into milestones: one row per milestone in `## Milestones` of the initiative `plan.md` (`file-contracts.md` `## Frontmatter and section contracts`), no milestone folders. The IDs come from `specstral new M --in I-###` when `plan` writes the rows, at its end, in build order. `plan` edits only full rows; an index row and its folder belong to `define`. Proposes type and rigor for each. Adds a `guard` milestone first when the project lacks guardrails, a `spike` milestone before the milestones that depend on its unknown, and proposes a `design` milestone before the first UI milestone (`milestone-types.md`).
- Initiative decisions: `I-###.D-##` in the initiative `plan.md`.
- An open question of a named milestone: a `- M-###: <question>` line in `## Open questions` of the initiative `plan.md`. `specstral new M-###` moves it into the milestone `spec.md` (`cli.md` `## CLI`). At the plan commit, no other line is left in that section.
- Too big (~8 milestones): split (`work-units.md` `## Units`).
- Applies the `Rule:` backlog rows for its own files and removes them (`commands.md` `## Start, interview, and close routines`).
