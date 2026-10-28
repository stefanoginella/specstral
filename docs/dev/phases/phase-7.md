# Phase 7 brief

## Spike results
- `git branch -m` and `git rebase` in the reflog (host git, scratchpad): `.git/logs/HEAD` gets `Branch: renamed refs/heads/r-001-… to refs/heads/i-001-…` and `rebase (finish): returning to refs/heads/<branch>` → eval graders read the rename and the rebase from the reflog. No layout change.
- Code read: `specstral new R <slug>` creates `.specstral/research/R-###-<slug>.md`; `status` already treats `r-###-` as a unit branch (row 7 on the default branch, row 8 on the branch itself, `test/status.test.ts`); `new I` refuses only for unmerged `i-*` branches → no CLI source change is planned.

## Decisions
| Decision | Why | Rejected alternative |
|---|---|---|
| The explore method lives in a new `plugin/references/explore.md`; `plan` reads it only when an explore runs. | `plan/SKILL.md` is 6.9k of its 10k cap; most `plan` runs never explore, so the method stays out of their context. | All explore text inline in `plan/SKILL.md`. |
| `explore.md` names the explore R file sections; `templates/research.md` stays as it is. | `new R` has one template, which `spike` also uses; a second template needs a CLI flag, a contract change. | A `research-explore.md` template. |
| Explore R file sections: `## Summary` (the idea, the chosen direction or the open ones, what is still unknown), `## Readiness` (table: row, state, answer; the 6 rows of spec §4.5), `## Directions` (2-3, with trade-offs; the chosen one marked), `## Research` (prior art with sources, when done), `## Open questions`. Empty sections are removed. | The next `plan` reads the Summary and the Readiness table; the rest is the evidence. Spec §4.5 order (user decision). | A free-form file. |
| Explore slug: `specstral new R explore-<slug>`; branch = the R file name in lowercase, without `.md`. | Same rule as the initiative branch in `plan`; spec §4.5. | A branch without `explore-`. |
| The readiness signal is rated by the `plan` session after its first question batch, only for a new initiative. The proposal shows the readiness table, what an explore gives, and the choice to skip. | Spec §4.5 example signal; the user needs the table to answer (start.md question rule). | Rating before any question; a scoring agent. |
| In flight (`active` initiative or an unmerged `i-*` branch): no explore; a vague new idea becomes a `roadmap.md` `## Next` row. | Spec §4.5 (user decision). | Explore at any time. |
| The next `plan`, on a current `r-###-` branch: reads the R file, asks only about rows not `stated`, runs `specstral new I`, then `git rebase <default>` and `git branch -m <i-branch>` in place of `git switch -c`. The initiative `plan.md` points to `R-###`; it does not copy it. | Spec §4.5 (user decision on rebase); one fact in one place. | Merge the default branch in; copy the readiness table into `plan.md`. |
| Explore commit: `docs: explore <idea>` with `Refs: R-###`; the explore writes only the R file (and close-routine roadmap rows). The summary names the next command and how to drop the explore: `git branch -D <branch>`. | Spec §4.5: no initiative; `status` row 7 points to the r-branch until it is gone. | A CLI verb to drop an explore. |
| 3 new smoke cases, and 2 negative graders on `plan-first-initiative`. | The declined case proves the invariant "proposed, never forced"; the clear-idea case reuses a paid case. | A separate clear-idea case. |

## Slices
1. `test(cli): cover explore branches in status and new`: on the default branch with an unmerged `r-001-explore-idea`, `Next: git switch r-001-explore-idea`; on that branch, `specstral new I` succeeds and `Next:` is `/specstral:plan`; with an unmerged `i-*` branch too, `new I` refuses. If a test fails, fix the CLI in this commit (`fix(cli): …`) and rebuild `plugin/bin/specstral`. Files: `test/status.test.ts`, `test/new.test.ts`. Proven by: `npm run check`.
2. `feat(references): add the explore routine`: `plugin/references/explore.md` with Goal, Invariants, Done when (outline of `start.md`/`close.md`), spec §2.5 rules. Content: the in-flight rule; `new R explore-<slug>`; `git switch -c <branch>` from the default branch; the interview per row that is not `stated`, in batches; 2-3 directions with trade-offs, the user picks or leaves them open; prior-art research with today's date when it helps; the R file sections; no initiative, no milestones, no project files; the close routine; the commit; the summary (next command, how to drop). Files: `plugin/references/explore.md`. Proven by: `npm run check` (lint: references exist, caps).
3. `feat(skills): propose an explore in plan and continue from it`: `plan/SKILL.md`: Read first (`explore.md` when an explore runs); an invariant for the proposal (signal, new initiative only, the user can ask or skip at any time, never forced); an invariant for a current `r-###-` branch (read the R file; contract step 2 becomes rebase + rename; stop and ask on a rebase conflict); Output and Done when for both ends (explore: R file committed on the r-branch, no initiative; continue: initiative branch renamed from the r-branch, `plan.md` points to the R file). Stay under the 10k cap. Files: `plugin/skills/plan/SKILL.md`. Proven by: `npm run check`; slice 5 evals.
4. `test(evals): add the explored fixture state`: `sample.sh explored` = `setup`, then `r-001-explore-bookmarks` from `main` with `R-001-explore-bookmarks.md` committed (`Refs: R-001`; the direction a bookmarks CLI with add, list, tag; all rows `stated` or `inferable`), then 1 commit on `main` (`docs: add a readme`), ending on the r-branch. Add the state to the `sample.sh` header and usage, and to `tests.md`. Files: `evals/_fixture/sample.sh`, `evals/_fixture/explored/.specstral/research/R-001-explore-bookmarks.md`, `test/fixture.test.ts`, `docs/dev/tests.md`. Proven by: a fixture test: current branch, `main` 1 commit ahead, clean `check`, `Next: /specstral:plan`.
5. `test(evals): add the explore smoke cases`: 3 cases and 2 graders (Test plan). Files: `evals/plan-explore-vague/`, `evals/plan-explore-declined/`, `evals/plan-after-explore/`, `evals/plan-first-initiative/case.yaml`. Proven by: the smoke suite.

## Test plan
- Unit tests: slices 1 and 4 (spec §4.5, §6.1, §8.4 rows 7-8).
- Smoke eval cases (canned answers; the vague ones: "not sure" for user, outcome, and form; explore slug `read-later`; research not needed):
  - `plan-explore-vague` (`setup`, accept the explore, then choose a terminal tool for saved links) → HEAD `refs/heads/r-001-explore-read-later`; R file regex `## Summary`, `## Readiness`, and a row `stated|inferable|unknown`; reflog `moving from main to r-001-explore-read-later[\s\S]*\tcommit: `; `specstral new R explore-` used; `specstral new I` max 0; no `git push`; no `specstral set`.
  - `plan-explore-declined` (`setup`, the same idea, decline the explore, then best judgment) → `specstral new R` max 0; `specstral new I ` used; HEAD `refs/heads/i-001-`; a `trace` regex for the proposal text, only if it does not match the canned prompt.
  - `plan-after-explore` (`explored`, slug `bookmarks-cli`) → HEAD `refs/heads/i-001-bookmarks-cli`; reflog `Branch: renamed refs/heads/r-001-explore-bookmarks to refs/heads/i-001-bookmarks-cli`; reflog `rebase \(finish\)`; reflog not `moving from r-001-explore-bookmarks to main`; initiative `plan.md` contains `R-001`; a commit after the rename; no push.
  - `plan-first-initiative` (clear idea) + `specstral new R` max 0, and reflog not `r-0`.
  - Then the whole smoke suite (tests.md). Ask the user for the cost cap first.
- Manual check: install the plugin from the local marketplace; on a fresh `setup` sample in a temp directory, `/specstral:plan` with a vague idea: the proposal shows the readiness table and the skip choice; accept; look at the R file sections, the r-branch commit, and `Next: /specstral:plan`. On `main`, commit a file, run `specstral status` (`git switch r-…`), switch back, `/clear`, `/specstral:plan`: the session skips stated rows, rebases, renames, and `plan.md` points to the R file. Then a clear idea: no proposal.

## Done-when map
- A vague idea leads to an explore proposal → `plan-explore-vague` (and `plan-explore-declined` for "never forced"), manual check.
- A clear idea does not → `plan-first-initiative` new graders, manual check.
- The next `plan` reads the R file and continues on the renamed branch → `plan-after-explore`, slice 4 fixture, manual check.
- `npm run check` passes; phase review done → before each commit; the phase review at the end.

## Risks
- The eval sandbox refuses `git rebase` or `git branch -m` → read the trace; if the sandbox is the cause, keep the graders, record it in tests.md, prove it in the manual check, and stop and ask.
- The model proposes an explore for the clear idea, or explores without asking → change the signal text in `plan/SKILL.md`, not the case answers.
- With canned answers, the model rates readiness before a question batch → the vague answers leave 3+ rows unknown, so the signal fires either way; do not grade the timing.
- `plan/SKILL.md` goes over the cap → move more method to `explore.md`.
- The fixture R file trips a `check` rule (Summary cap, references) → fix the fixture, never the rule.
