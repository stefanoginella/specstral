# Phase 9c brief

## Spike results
- None. No new platform behavior: the scripted eval user of Phase 9b (`tests.md`) grades the interview and gate-1 text from `.git/eval-user.jsonl`.

## Decisions
| Decision | Why | Rejected alternative |
|---|---|---|
| 9 architecture topics in 10 sections (structure and boundaries are 2; spec §4.5, §7.2), with `## Target` first in `architecture.md` | The user chose 8 topics plus target; the other topics depend on target, and `define` and `build` read `architecture.md` | Target in `vision.md`: `define` and `build` do not read it |
| The topic list is the topic sections of `templates/architecture.md` (all but `## Token file`); `plan` reads the template in every run | One list; the section is also the record (`None: <reason>`) | The list in the plan skill body too: a second copy, and the body is at its cap |
| No CLI check for the topic sections | A brownfield `architecture.md` or an older project has gaps by design: a missing section means "the next `plan` asks it" | A `check` warning per missing section: noise in every project until its next plan |
| The no-ID rule lives in `start.md`; `define`, `build`, `uat` point to it | One source; `start.md` already reads the `Next:` line | One line in each skill: 3 copies |
| "Major HOW choice" is one line, `- Major HOW choice: …`, in `skills/define/SKILL.md` and `references/build-rules.md`; prompt lint checks the 2 lines are equal | Each command loads only its own file; lint keeps the copy true (precedent: the severity definitions) | The line in `interview.md`: `build` would load 5k chars for one line |
| `strict` `plan.md` `## Approach` points to the spec `D-##` rows of major choices; it does not copy them | One fact, one place (spec §2.4) | The choice in both files |
| A new major HOW choice in `build`: `- Gate 3:` blocker, ask, answer as a `D-##` in `report.md` (and the `architecture.md` line when it is project-wide), remove the blocker; no `specstral set` | The spec does not change, so the hash stays (spec §4.7) | The amendment flow: a new approval and a new AC-test commit for no AC change |
| `define-strict` moves to the scripted user | Gate-1 text is gradable only from the ask log | A new strict case: one more strict define run |
| Fixtures `planned` and `design-planned`: `architecture.md` gets all 10 topic sections | Later plan cases ask no topic again, so their batch counts stay stable | Old fixtures: `plan-resume` and others ask topics, and their graders drift |

Reminder results: no ID → spec §4.3 + slice 3; strict approach at gate 1 → spec §4.6 + slice 5; architecture topics → spec §4.5, §7.2 + slices 1-2; lean HOW → spec §4.6, §4.7, §2.3 + slices 4, 6; "use your recommendations" stays → gate 1 marks those `D-##` rows (spec §4.6), the plan summary already lists them; open items → the eval cases and the cost check below.

## Slices
1. `feat(templates): add the architecture topic sections`: in `plugin/templates/architecture.md`, add `## Target` (first), `## Data storage`, `## Access`, `## Background work`, `## Logs and monitoring`, each with a comment and a `None: <reason>` example where it fits (spec §7.2); keep the cap comment. Add all 10 topic sections to `evals/_fixture/planned/.specstral/architecture.md` and `evals/_fixture/design-planned/.specstral/architecture.md` (a private tool; one JSON file; Access, Background work, Logs: `None: <reason>`; move the data-file fact from `## Boundaries` to `## Data storage`). Files: those 3. Proven by: `npm run check` (template tests, bundle).
2. `feat(skills): plan asks each architecture topic`: in `plugin/skills/plan/SKILL.md`, the plan's part of the tree gets the topics after the initiative branch: each topic section of the architecture template that `architecture.md` does not answer, or that this initiative changes; the user decides, or the session writes `None: <reason>` when the input shows it does not apply (spec §4.5). Read first: the architecture template in every run. Done when: each topic section has content or `None: <reason>`; the summary lists the `None` topics. Trim wording so the body stays ≤12,000 chars, with no rule lost. New case `evals/plan-architecture/` and new graders in `evals/plan-interview/case.yaml`. Proven by: `npm run check`; smoke cases below.
3. `feat(references): run define, build, and uat without an ID by Next`: one invariant in `plugin/references/start.md` (spec §4.3); in the `Read first` line of `define`, `build`, `uat`, replace "Without an ID, use the milestone in the `Next:` line." with a pointer to that rule. New cases `evals/define-no-id/`, `evals/build-no-id/`. Proven by: `npm run check`; those 2 cases.
4. `feat(skills): define asks the major HOW choices`: in `plugin/skills/define/SKILL.md`, an invariant with the `- Major HOW choice: …` line (spec §4.6), at both rigors, answer as an `M-###.D-##` row in `## Decisions`; strict `## Approach` points to those rows. Gate 1 shows the `D-##` rows, marked when taken from "use your recommendations for the rest". New case `evals/define-how/`. Proven by: `npm run check`; `define-how`.
5. `feat(skills): show the strict approach at gate 1`: the gate-1 invariant of `define` shows `## Approach` (the shape and each choice with its reason) before the tasks and the test design (spec §4.6). Move `evals/define-strict/` to the scripted user, with a grader for the approach. Proven by: `define-strict`.
6. `feat(references): build asks a new major HOW choice`: in `plugin/references/build-rules.md`, follow the spec `D-##` rows (a departure is a big change: gate 3, the command's route); the same `- Major HOW choice: …` line; a new major choice → `- Gate 3:` blocker, ask, answer to `report.md` `## Decisions`, no new approval (spec §4.7); the "non-blocking decision yourself" rule names the smaller choices only. In `scripts/lint-prompts.ts`, check the 2 lines are equal; update the prompt-lint row of `docs/dev/tests.md`. Proven by: `npm run check` (lint fails on a changed copy: try it once by hand).
7. `docs: record the phase 9c evals and manual check`: Notes line, status `done`, Phase 10 reminders.

## Test plan
- Unit tests: none; the CLI does not change. The lint rule of slice 6 is proven by a manual edit that makes it fail, then revert.
- Smoke eval cases (scripted user unless noted; the ask tool name in `append_system_prompt`, as in `define-interview`):
  - `plan-architecture` (new): `setup` fixture; a small web app idea for a team (sign-in, shared data, hosted); user: skip the explore, else the first option, no "use your recommendations" → asked; an ask log question about storage (`stor|database`), one about access (`sign.?in|log.?in|auth|access`), one about hosting (`host|deploy`); each of the 10 topic sections in `architecture.md` followed by a non-comment line; a topic batch before `specstral new M --in`.
  - `plan-interview` (graders added): the 10 topic headings in `architecture.md`; `## Access` content holds `None` (a one-user CLI, decided by "use your recommendations").
  - `define-how` (new): `defined` fixture, `/specstral:define M-002` (tags: a stored-format change that `architecture.md` does not answer); user: first option, yes at the approval → a non-approval question that names tags and the data (`tag` and `stor|file|format|field|JSON`); a `| D-0\d |` row in the M-002 `spec.md`; the approval question holds `D-0\d`; ask before approve; approved.
  - `define-strict` (moved): user: first option, yes at the approval → existing graders, plus the approval question holds `[Aa]pproach` and `T-01`.
  - `define-no-id` (new): `defined` fixture (Next: build M-001), `/specstral:define` → `specstral status` ran; no `specstral new M`, no `specstral set`, no Write or Edit under `.specstral/`, no `git commit`.
  - `build-no-id` (new): `uat` fixture (Next: uat M-001), `/specstral:build` → `specstral status` ran; no `specstral set`, no Write or Edit, no `git commit`.
  - Then the whole smoke suite. Ask the user for the cost cap first. Cost check: compare the cost and batch count of `plan-interview` and `define-interview` with Phase 9b (suite $46.80); record both in the Notes line.
- Manual check (fresh sample project in a temp folder, plugin from the local marketplace): `/specstral:plan` with a small web app idea → the topic questions, `architecture.md` sections, `None` topics in the summary; set one milestone `strict` in the split. `/specstral:define` (no ID, Next names define) → it takes that milestone; a major HOW question; gate 1 shows the `D-##` rows. `/specstral:define` again after the approval → it stops and shows `Next: /specstral:build M-###`. `/specstral:uat` → it stops. `/specstral:define M-###` on the strict milestone → gate 1 shows the approach.

## Done-when map
- `plan` asks each topic, or records it as not applicable; smoke evals → slices 1-2, `plan-architecture`, `plan-interview`.
- `define` asks the major HOW choices of a `lean` milestone; strict gate 1 shows the approach; smoke evals → slices 4-5, `define-how`, `define-strict`.
- No ID stops when `Next:` names another command or no milestone → slice 3, `define-no-id`, `build-no-id`, manual check (`uat`).
- `npm run check` passes; the phase review is done → each slice; the review before slice 7.

## Risks
- The plan body goes over 12,000 chars → shorten wording first; when a rule must go, stop and ask.
- More batches push a plan case over `max_turns` or its timeout → raise the case limit, and record the cost in the Notes line.
- Older plan cases with canned answers (`plan-first-initiative`, `plan-design`, `plan-after-explore`) change: the session now writes all topic sections → a failing grader that counts files or batches is a grader fix, not a prompt fix; record it.
- `define-how` asks the tags format as a WHAT question, or not at all → read the ask log; a rule that the trace shows is unclear is a prompt fix, a too-narrow regex is a grader fix.
- `build` and the gate-3 HOW question have no smoke case (hard to plant) → keep the Phase 10 reminder; the review checks the wording against spec §4.7.
