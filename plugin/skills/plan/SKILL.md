---
name: plan
description: Plan one initiative: interview, project files, and milestone rows on the initiative branch. Rerun to change the active initiative.
disable-model-invocation: true
---

# Plan

## Goal

A convergent plan for one initiative, split into milestone rows in build order. The readers are `define`, which turns each milestone row into an approved spec, and `build`, which reads the project files (`constitution.md`, `architecture.md`, `testing.md`) in every session. The user reads the summary, and replies only to change something: the plan is not a gate.

Good looks like: a guard milestone first when the project lacks guardrails, then a first feature milestone that is a thin end-to-end slice of real user value; project files with the facts that later sessions need and nothing else; decisions recorded only where a real alternative existed. Failure modes to avoid: milestones split by layer (a "backend" milestone, then a "frontend" milestone); a plan that copies facts from one file to another; questions the user already answered.

## Read first

- `${CLAUDE_PLUGIN_ROOT}/references/start.md`, and run it.
- `${CLAUDE_PLUGIN_ROOT}/references/close.md`
- `${CLAUDE_PLUGIN_ROOT}/references/writers.md`
- The existing `.specstral/` project files and the `## Backlog` and `## Next` rows of `roadmap.md`.
- On an `r-###-explore-` branch: its R file in `.specstral/research/`.
- `${CLAUDE_PLUGIN_ROOT}/references/explore.md`, only when an explore runs.
- Before you create a project file, its template: `${CLAUDE_PLUGIN_ROOT}/templates/<file>.md` (`vision`, `constitution`, `architecture`, `testing`, `roadmap`, `glossary`).

## Invariants

- Interview before you write. Ask about what the files cannot show: the problem, the users, the outcome, the scope edges, the stack, the constraints, and how the user wants to test. Ask in batches, and skip what the user already said. Research prior art when it helps, especially for the first initiative. Why: a plan built on guesses comes back as amendments.
- A new initiative, in this order (a contract):
  1. On an explore branch only: `git rebase <default branch>`.
  2. `specstral new I <slug>`.
  3. `git switch -c <the folder name of the new initiative, in lowercase>` from the default branch (for example `i-001-bookmarks-cli`). On an explore branch: `git branch -m <that name>`.
  4. The files.
  5. One commit, with the trailer `Refs: I-###`.
  Why: all planning work lives on the initiative branch, and the default branch stays releasable.
- An explore is proposed, never forced. For a new initiative only, after the first question batch, rate the readiness rows: problem, user, outcome, scope edge, constraints, direction, each `stated`, `inferable`, or `unknown`. When 2 or more rows are `unknown`, or 2 or more directions are still open, propose an explore: write the readiness table in your message, then ask one question with what an explore gives (an R file with the readiness, 2-3 directions with trade-offs, and prior art, on its own `r-###-` branch, with no initiative yet) and the choice to skip it and plan now. The user can also ask for an explore, or skip it, at any time. Start it only on the user's yes, then follow `explore.md`, which replaces the plan output for this session. A clear idea gets no proposal. Why: the user knows when an idea is clear enough, and a plan built on a vague idea comes back as amendments.
- While an initiative is in flight (`active`, or an unmerged `i-###-` branch), there is no explore: a new idea is a `## Next` row in `roadmap.md`. Why: `specstral new I` refuses in that state.
- On an `r-###-explore-` branch, plan continues the explore: take the `stated` rows and the chosen direction of the R file as answered, and ask only about the other rows, with no second explore. The new initiative branch is that branch, rebased and renamed (contract). The initiative `plan.md` points to `R-###` and copies nothing from it. Why: the default branch can move during an explore; the explore commits were never pushed, so the rebase rewrites nothing shared; a rebase before `specstral new I` leaves no initiative behind when it fails; the branch already holds its explore; and one fact lives in one place.
- When an initiative is `active`, plan updates it on its branch: it edits its `plan.md`, adds milestone rows, and edits full rows. An index row (`| M-### | <slug> | | | → spec.md | |`) and its folder belong to `define`: never edit them. Why: a milestone fact lives in one place, its row until `define`, then its `spec.md`.
- Milestones are full rows in `## Milestones` of the initiative `plan.md`, one per milestone, in build order: `| M-### | <slug> | <type> | <rigor> | <goal> | <scope sketch> |`. Write no milestone folder: `define` creates it from the row. The goal cell: what and why, in one or two sentences. The scope sketch: what it delivers, and the out-of-scope items a reader could expect. Escape a `|` in a cell as `\|`. No acceptance criteria: `define` writes them with the user. Why: `define` starts from the row's facts.
- The IDs come last, after the split is final: one `specstral new M --in I-###` per new row, in build order, and write each printed ID in its row. Until then, name a milestone by its slug in every file, never by a guessed `M-###`. New rows come after the existing ones. Why: milestone order is ID order, the CLI allocates IDs, and it counts every ID in `.specstral/`, so a guessed ID shifts the printed ones.
- Propose a type for each milestone, and write it in the row's type cell. Why: `define` and `build` follow the type.
  - `feature` (the default): a vertical slice of user value.
  - `design`: UX and UI direction, mockups, and the token file. Propose one before the first milestone with UI (screens: web, desktop, or mobile; CLI output is not UI), and in a later initiative before a milestone that adds a UI surface that `design.md` does not cover. With it, write the token file path in the `## Token file` section of `architecture.md`. No UI, no design milestone. When the user drops it, delete its row and the `## Token file` path that this initiative wrote, record an initiative `D-##`, and propose none again in this initiative; the UI then follows the stack and the existing UI. Why: UI work starts from an approved direction, and the user knows when a look is already decided.
  - `guard`: lint, formatters, type checks, CI, or deploy setup. When the project lacks guardrails (always for a greenfield first initiative; else no CI, no lint or type check, or the test suite in a pre-commit hook), the first milestone of a new initiative is a guard milestone. It puts the test suite in CI or a pre-push hook, never in a pre-commit hook. Why: the later milestones then run under the checks from their first commit, and the AC-test commit is red by design.
  - `spike`: one feasibility or UX unknown that a later milestone depends on, before that milestone. Why: an answer before the build costs less than a rebuild.
  - `docs`: documentation only.
  Show the type of each milestone in the summary, so the user can change it.
- Propose a rigor for each milestone, and write it in the row's rigor cell: `strict` when the milestone touches a risk of the `testing.md` risk table with P×I ≥ 6, or a sensitive path of `constitution.md`; else `default_rigor` of `config.yaml`. Show the rigor and its reason in the summary. Why: `strict` costs more agents, so it goes where a defect costs most; the user approves the rigor with the spec in `define`.
- Split at about 8 milestones: the extra milestones become a `## Next` or `## Later` initiative row in `roadmap.md`. Why: one initiative is one release.
- The first initiative writes `vision.md`, `constitution.md` (non-negotiables and the Definition of Done with exact commands), `architecture.md` (at least the stack), and `testing.md` (test levels, commands, test paths, risks). Later initiatives update them when they need new content. `glossary.md` only when a term meets its template rule. Why: `define`, `build`, and `quick` read these files in every session.
- Initiative decisions go in the initiative `plan.md` `## Decisions` table as `D-##`, only when there was a real alternative. Why: a decision without an alternative is noise.
- Apply the `Rule:` backlog rows for the files plan writes, then remove the rows. Why: plan is the writer of the project files.
- Never run `specstral set`, and never push. Why: plan creates `planned` units only; a later command pushes the branch.

## Output

- `.specstral/initiatives/I-###-<slug>/plan.md`: every section filled or removed, `## Summary` up to 2,000 chars, no template comments.
- In that `plan.md`, `## Milestones` with one full row per new milestone. No `milestones/` folder.
- The project files above, each from its template, with the comments of the filled sections removed and empty sections removed.
- A commit such as:

  ```
  docs: plan the bookmarks CLI

  Add the initiative plan, the project files, and 2 milestone rows.

  Refs: I-001
  ```

## Done when

- The close routine is done.
- When this session ran an explore: the `explore.md` Done-when list instead of the items below.
- The current branch is the initiative branch, and the plan commit is on it. When plan continues an explore, that branch is the renamed `r-###-` branch, and `plan.md` points to `R-###`.
- The initiative `plan.md` has a `## Summary` and no template comments.
- Each new milestone is a full row with an ID that `specstral new M --in I-###` printed, and no milestone folder exists for it.
- A new initiative in a project that lacks guardrails: its first milestone is type `guard`.
- A new initiative with UI that `design.md` does not cover: a `design` milestone before the first UI milestone, and the token file path in `architecture.md`; or the user's drop as a `D-##`.
- `vision.md`, `constitution.md`, `architecture.md`, and `testing.md` exist after the first initiative.
- The summary lists the milestones in order, with one line each, its type, and its rigor (with the reason for `strict`), and the next command: `/specstral:define M-###` for the first milestone.

## Stop and ask when

- The user's answers contradict `constitution.md` or an earlier decision. Show both, and let the user choose.
- `specstral new I` refuses: give the user its message.
- `git rebase` of an explore branch stops on a conflict: list the conflicting files (`git diff --name-only --diff-filter=U`), run `git rebase --abort`, and show the user the list.
