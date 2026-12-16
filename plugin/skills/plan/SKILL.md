---
name: plan
description: Plan one initiative: interview, project files, and milestone rows on the initiative branch. Rerun to continue or to change the active initiative. Usage: /specstral:plan [idea | focus]
disable-model-invocation: true
---

# Plan

## Goal

A convergent plan for one initiative, split into milestone rows in build order. The readers are `define`, which turns each milestone row into an approved spec, and `build`, which reads the project files in every session. The user reads the summary, and replies only to change something: the plan is not a gate.

Good looks like: a guard milestone first when the project lacks guardrails, then a first feature milestone that is a thin end-to-end slice of real user value; project files with the facts that later sessions need and nothing else. Failure modes to avoid: milestones split by layer (a backend, then a frontend milestone); a plan that copies facts from one file to another; questions the user already answered.

## Read first

- `${CLAUDE_PLUGIN_ROOT}/references/start.md`, and run it.
- `${CLAUDE_PLUGIN_ROOT}/references/interview.md`
- `${CLAUDE_PLUGIN_ROOT}/references/close.md`
- `${CLAUDE_PLUGIN_ROOT}/references/writers.md`
- `${CLAUDE_PLUGIN_ROOT}/references/agents.md`, before the first spawn.
- The existing `.specstral/` project files (area files only for the topics this run asks or changes) and `roadmap.md`.
- `${CLAUDE_PLUGIN_ROOT}/references/roadmap-match.md`; its `plan` part: a no-input run's idea.
- On an `r-###-explore-` branch: its R file in `.specstral/research/`.
- `${CLAUDE_PLUGIN_ROOT}/references/explore.md`, on an `r-###-explore-` branch (its `## Plan after an explore`), or when an explore runs.
- `${CLAUDE_PLUGIN_ROOT}/templates/architecture.md`, in every run: its sections before `## Token file` are the architecture topics.
- Before you create another project file, its template: `${CLAUDE_PLUGIN_ROOT}/templates/<file>.md` (`vision`, `constitution`, `testing`, `roadmap`, `glossary`).

## Invariants

- Interview first, by `interview.md`. The plan's part of the tree: the initiative (problem, users, outcome, scope edges, constraints, direction), then the architecture topics (below), then the facts that the other project files need (Definition of Done, how the user wants to test, risks, sensitive paths). Research prior art when it helps. The draft is the initiative `plan.md`. Then write the project files. Why: a plan built on guesses comes back as amendments.
- The milestone split is the last batch (after it, only the due rows of a row it drops): each milestone with its slug, type, rigor, and reasons, the recommended split first. The user can change the split until the commit. Why: the split sets the next sessions, and is the user's only view of the result before the commit.
- Architecture topics: ask each one that `architecture.md` does not answer or that this initiative changes, the target first (the others depend on it). A topic that the input shows does not apply: ask nothing, write `- None: <reason>`. Why: a choice that the session takes alone is a guess that later sessions build on.
- A new initiative, in this order (a contract):
  1. The first batch, and the explore proposal when it is due (below). On an explore branch with its explore commit: `git rebase <default branch>` instead.
  2. `specstral new I <slug>`.
  3. `git switch -c <the folder name of the new initiative, in lowercase>` from the default branch (like `i-001-bookmarks-cli`). On an explore branch: `git branch -m <that name>`.
  4. The rest of the interview, each answer saved in the new `plan.md`; the project files; the split batch; the rows and their IDs.
  5. One commit, with the trailer `Refs: I-###`.
  Why: the answers need a draft to go into, all planning work lives on the initiative branch, and the default branch stays releasable.
- An explore is proposed, never forced. For a new initiative only, after the first question batch, rate the readiness rows: problem, user, outcome, scope edge, constraints, direction, each `stated`, `inferable`, or `unknown`. When 2 or more rows are `unknown`, or 2 or more directions are still open, propose an explore: write the readiness table in your message, then ask one question with what an explore gives (an R file with the readiness, 2-3 directions with trade-offs, and prior art, on its own `r-###-` branch, with no initiative yet) and the choice to skip it and plan now. The user can also ask for or skip an explore at any time. Start it only on a yes, by `explore.md`, which replaces the plan output for this session. A clear idea gets no proposal. Why: the user knows when an idea is clear enough, and a plan built on a vague idea comes back as amendments.
- While an initiative is in flight (`active`, or an unmerged `i-###-` branch), there is no explore: a new idea is a `## Next` row in `roadmap.md`. Why: `specstral new I` refuses in that state.
- When an initiative is `active`, plan updates it on its branch, and never runs `specstral new I` again: it continues a stopped plan's uncommitted draft, edits its `plan.md`, adds milestone rows, and edits full rows. An index row (`| M-### | <slug> | | | → spec.md | |`) and its folder belong to `define`: never edit them. Why: a milestone fact lives in one place, its row until `define`, then its `spec.md`.
- Milestones are full rows in `## Milestones` of the initiative `plan.md`, one per milestone: `| M-### | <slug> | <type> | <rigor> | <goal> | <scope sketch> |`. Write no milestone folder: `define` creates it from the row. The goal cell: what and why, in one or two sentences. The scope sketch: what it delivers, and the out-of-scope items a reader could expect. Escape a `|` in a cell as `\|`. No acceptance criteria: `define` writes them with the user. Why: `define` starts from the row's facts.
- The IDs come last, after the split is final: one `specstral new M --in I-###` per new row (no slug), and write each printed ID in its row. Until then, name a milestone by its slug in every file, never by a guessed `M-###`; then replace each slug with its ID. Why: the CLI counts every ID in `.specstral/`, so a guessed ID shifts the printed ones.
- The row order is the build order: put each new row where the split says, among or after the full rows, and reorder full rows to match. Never put a new row above an index row: one asked there goes below the last index row; say so in the summary. Never renumber a milestone. Why: `status` follows the row order; an ID names one milestone for good.
- A full row that the user drops: delete it, with an initiative `D-##` that names its ID, and ask about its due rows. Why: the `D-##` records the retired ID.
- Propose a type for each milestone, and write it in the row's type cell. Why: `define` and `build` follow the type.
  - `feature` (the default): a vertical slice of user value.
  - `design`: UX and UI direction, mockups, and the token file. Propose one before the first milestone with UI (screens: web, desktop, or mobile; CLI output is not UI), and in a later initiative before a milestone that adds a UI surface that `design.md` does not cover. With it, write the token file path in the `## Token file` section of `architecture.md`. A design of more than ~8 ACs splits by surface, each before the first milestone that uses its surface. No UI, no design milestone. When the user drops it, delete its row (above) and the `## Token file` path that this initiative wrote, and propose none again in this initiative; the UI then follows the stack and the existing UI. Why: UI work starts from an approved direction, and the user knows when a look is already decided.
  - `guard`: lint, formatters, type checks, CI, or deploy setup. When the project lacks guardrails (always for a greenfield first initiative; else no CI, no lint or type check, or the test suite in a pre-commit hook), the first milestone of a new initiative is a guard milestone. It puts the test suite in CI or a pre-push hook, never in a pre-commit hook. Why: the later milestones then run under the checks from their first commit, and the AC-test commit is red by design.
  - `spike`: one feasibility or UX unknown that a later milestone depends on, before that milestone. Why: an answer before the build costs less than a rebuild.
  - `docs`: documentation only.
- Propose a rigor for each milestone, and write it in the row's rigor cell: `strict` when the milestone touches a risk of the `testing.md` risk table with P×I ≥ 6, or a sensitive path of `constitution.md`; else `default_rigor` of `config.yaml`. The split question shows the reason of each rigor: the sensitive path, or the risk rows with their P and I (the highest ones when none reaches 6). Why: `strict` costs more agents, so it goes where a defect costs most; the user sees why, and approves the rigor with the spec in `define`.
- Split at about 8 milestones: the extra milestones become a `## Next` or `## Later` initiative row in `roadmap.md`. Why: one initiative is one release.
- The first initiative writes `vision.md`, `constitution.md` (non-negotiables and the Definition of Done with exact commands), `architecture.md` (each topic), and `testing.md` (test levels, commands, test paths, risks). A non-negotiable or a sensitive path that the input does not state is a recommended option in an interview batch first. Later initiatives update them when they need new content. `glossary.md` only when a term meets its template rule. Why: `define`, `build`, and `quick` read these files in every session.
- `## Open questions` of the initiative `plan.md`: `- <question>` lines in the draft; at the commit, only `- M-###: <question>` lines of full rows of this initiative (`specstral new M-###` moves them into the spec, and `define` answers them). Why: an open question needs an owner.
- Initiative decisions go in `## Decisions` of the initiative `plan.md` as `D-##`, only when there was a real alternative. Why: a decision without an alternative is noise.
- Apply the `Rule:` backlog rows for the files plan writes, then remove the rows. Why: plan is the writer of the project files.
- Never run `specstral set`, and never push. Why: plan creates `planned` units only; a later command pushes the branch.

## Output

- `.specstral/initiatives/I-###-<slug>/plan.md`: every section filled or removed, `## Summary` up to 2,000 chars.
- The project files above, each from its template.
- One commit, for example `docs: plan the bookmarks CLI`.

## Done when

- The close routine is done.
- When this session ran an explore: the `explore.md` Done-when list instead of the items below.
- The current branch is the initiative branch, and the plan commit is on it.
- The initiative `plan.md` has a `## Summary`, and no `## Open questions` line without an `M-###:` tag.
- The split batch came after the project files, before `specstral new M --in`.
- Each new milestone is a full row with an ID that `specstral new M --in I-###` printed, and no milestone folder exists for it. No existing row changed its ID, no new row is above an index row, and a dropped row has a `D-##` with its ID.
- A new initiative in a project that lacks guardrails: its first milestone is type `guard`.
- A new initiative with UI that `design.md` does not cover: a `design` milestone before the first UI milestone, and the token file path in `architecture.md`; or the user's drop as a `D-##`.
- `vision.md`, `constitution.md`, `architecture.md`, and `testing.md` exist after the first initiative; `architecture.md` has each topic section, with content or a `- None:` line.
- The summary lists each open item of the input with its result, the `D-##` rows whose Why starts with `Recommended, not asked:`, the `None` topics, and the milestones in order, with one line each, its type, and its rigor (with the reason for `strict`), and the next command: `/specstral:define M-###` for the first milestone.

## Stop and ask when

- The user's answers contradict `constitution.md` or an earlier decision. Show both, and let the user choose.
- `specstral new I` refuses: give the user its message.
- `git rebase` of an explore branch stops on a conflict: list the conflicting files (`git diff --name-only --diff-filter=U`), run `git rebase --abort`, and show the user the list.
