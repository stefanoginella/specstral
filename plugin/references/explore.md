# Explore routine

An explore turns a vague idea for a new initiative into a clear one, before any plan. `plan` runs this routine only when the user accepts or asks for an explore; it reads `## Proposal` for each new initiative, after the first question batch.

## Goal

One `R-###-explore-<slug>.md` file, committed on its own branch, that holds what the next `/specstral:plan` session needs to plan the initiative without asking again. The readers: the next `plan` session, which reads the `## Summary` and the `## Readiness` table and asks only about the rows that are not `stated`; and the user, who decides the direction. Failure modes to avoid: a plan written early (an initiative, milestones, or project files); a readiness table that marks a guess as `stated`; one direction shown as if it were the only one.

## Invariants

- The explore starts in this order (a contract):
  1. `specstral new R explore-<slug>`.
  2. `git switch -c <the R file name in lowercase, without .md>` from the default branch (for example `r-001-explore-read-later`).
  Why: the next `plan` finds the explore through its branch, and renames that branch to the initiative branch.
- The R file is the draft of the interview (`<plugin root>/references/interview.md`): write the answers of the batches before the explore into it at once, then each answer and research result when it arrives. It stays uncommitted until the explore's end; a rerun of `plan` on the branch continues from it. Why: the explore commits once, so a stopped explore has only its R file.
- The explore takes the top of the interview tree: the problem, the user, the outcome, and the direction; `plan` takes the rest. Ask about the readiness rows that are not `stated`, and skip what the user already said. Rows (in this order): problem, user, outcome, scope edge, constraints, direction. States:
  - `stated`: the user said it.
  - `inferable`: it follows from what the user said or from the project files; the answer says from what.
  - `unknown`: neither.
  Why: the next `plan` asks only about rows that are not `stated`, so a guess marked `stated` is never asked.
- Show 2-3 directions, each with its trade-offs (what it gives, what it costs, what it rules out). The user picks one, or leaves them open. Why: one direction from a model tends to be the obvious one, and the user knows the context.
- Research prior art when it helps the user choose a direction, with `researcher` agents by `interview.md`. Record each source with its date. Why: prior art shows what users already use and what failed.
- The explore writes only the R file, and the close-routine rows of `roadmap.md` (backlog and manual actions). No initiative, no milestones, no other project files. Why: those belong to the next `plan`, which may start from a different direction.
- Never run `specstral set`, and never push. Why: the next `plan` rebases this branch, and a rebase must rewrite nothing pushed.

## Output

`.specstral/research/R-###-explore-<slug>.md`, from the CLI template. `## Summary`, then `## Readiness`, come first (a contract); the other sections follow, in this order.

- `## Summary`: up to 2,000 chars: the idea, the chosen direction or the open ones, and what is still unknown.
- `## Readiness`: a table, one row each, in the order above. An `unknown` row has `–` as its answer.

  | Row | State | Answer |
  |---|---|---|
  | problem | stated | Saved links are lost across chats and notes. |
  | user | inferable | One developer: the links are the user's own (from the problem row). |
  | outcome | stated | Save a link with one command, and list all links newest first. |

- `## Directions`: 2-3 directions with their trade-offs. Mark the chosen one with `(chosen)` after its name.
- `## Research`: prior art, each with its source (URL or name) and the date of the search. Only when research ran.
- `## Open questions`: `- <question>`, one per line.

The commit, for example:

```
docs: explore a read-later tool

Add the explore result: readiness, two directions, and the open
questions.

Refs: R-001
```

## Proposal

`plan` reads this section for a new initiative, after the first question batch.

- For a new initiative only, after the first question batch, rate the readiness rows: problem, user, outcome, scope edge, constraints, direction, each `stated`, `inferable`, or `unknown`. When 2 or more rows are `unknown`, or 2 or more directions are still open, propose an explore: write the readiness table in your message, then ask one question with what an explore gives (an R file with the readiness, 2-3 directions with trade-offs, and prior art, on its own `r-###-` branch, with no initiative yet) and the choice to skip it and plan now. The user can also ask for or skip an explore at any time. A clear idea gets no proposal. Why: a plan built on a vague idea comes back as amendments.
- While an initiative is in flight (`active`, or an unmerged `i-###-` branch), there is no explore: a new idea is a `## Next` row in `roadmap.md`. Why: `specstral new I` refuses in that state.

## Plan after an explore

`plan` reads this section on an `r-###-explore-` branch.

- With no commit of its own on the branch (`git log <default branch>..HEAD` is empty), the explore is not finished: continue it by this file from its R file. Why: the explore commits once, at its end.
- With its explore commit, plan builds on the explore: take the `stated` rows and the chosen direction of the R file as answered, and ask only about the other rows, with no second explore. On an explore branch with its explore commit: `git rebase <default branch>` instead, in step 1 of the new-initiative order of `plan`. On an explore branch: `git branch -m <that name>`, in its step 3. The initiative `plan.md` points to `R-###` and copies nothing from it. Why: the default branch can move during an explore, and the explore commits were never pushed; a rebase before `specstral new I` leaves no initiative behind when it fails; one fact lives in one place.
- Done when: the initiative branch is the renamed `r-###-` branch, and `plan.md` points to `R-###`.

## Done when

- The close routine is done.
- The current branch is the `r-###-explore-<slug>` branch, and the explore commit is on it.
- The R file has a `## Summary` and a `## Readiness` table with the 6 rows.
- No initiative or milestone was created, and no project file other than `roadmap.md` changed.
- The session summary gives the direction (or the open ones), the rows that are still `unknown`, the next command `/specstral:plan` (from the `Next:` line), and how to drop the explore: `git switch <default branch>`, then `git branch -D <the r-branch>`.
