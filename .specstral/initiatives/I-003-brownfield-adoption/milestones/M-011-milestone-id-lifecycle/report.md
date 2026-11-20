---
id: M-011
changelog:
  - "Changed: `specstral status` follows the row order of an initiative's `## Milestones` table, so a milestone keeps its ID when a re-plan puts a new one before it; a folder with no row comes after the rows."
  - "Changed: `/specstral:plan` places a new milestone where the split puts it (never above a defined milestone), never renumbers a milestone, and records a dropped milestone's ID in a decision."
  - "Fixed: `specstral check` no longer reports a reference to a milestone ID that a removed row or folder retired; it reads the IDs from the git history."
---

## Checklist

- [x] AC-01: `status` lists the milestones in row order, and `Next:` names the first not-done one in that order
- [x] AC-02: `status` lists a milestone folder with no row after the rows, in ID order
- [x] AC-03: `check` gives no `reference` finding for an ID that was a row or a milestone folder in the history
- [x] AC-04: `check` still reports an ID that was never a row or a unit file or folder (text only)
- [x] AC-05: `plan` writes a new row above a `planned` full row with the printed ID, and no row changes its ID
- [x] AC-06: `plan` puts a row asked above a milestone with a folder below the last index row, and says so
- [x] AC-07: `plan` deletes a dropped `planned` row with an initiative `D-##` that names its ID, and a later `new M --in` prints a higher ID
- [x] review (1 combined reviewer, 1 fix round with a re-review; 4 findings: 3 fixed, 1 listed; the prompt rules and privacy rules checked on the plan skill)
- [x] verify: `npm run check` passes (288 tests, bundle current, plugin and marketplace validate, budget ~895 tok, prompt lint 0; plan skill body 11,998 of 12,000 chars); `specstral check M-011` 0 errors; `plugin/bin/specstral check` on this repo 0 errors (the 12 retired-ID errors are gone); smoke run of the 15 plan cases that the plan skill change reaches, on de14e5e (`evals/results/m011`, $13.21 in all of the $35 cap): all at 0.8 or more, the 3 AC cases at 1.00, plan-first-initiative 0.96 (`new-milestone-ids`: a grader false fail, the 3 `new M --in` calls printed after an `echo none` in one command; 0.96 before this change too); the other cases skipped: no other skill reads a changed file, and the CLI change alters no output of a fixture state (its rows are in ID order); manual check skipped: it needs an interactive plan with the installed plugin, and the user runs it in `uat`; visual check skipped: no UI

## AC tests

- 9d75846: `npm test`; `node scripts/eval-suite.ts --out evals/results/m011 --cap 35 --runs 1 --lanes 3 <the 3 plan-replan cases>`, from a worktree at 9d75846 → `npm test`: 3 failing: status lists by ID (AC-01, AC-02), check reports the history IDs M-005 and M-006 (AC-03); evals red ($1.37): plan-replan-insert renumbers tags to M-004 to put search before it (AC-05), plan-replan-drop deletes the tags row with no `D-##` (AC-07). green: AC-04 and the AC-07 `new M --in` test (today's check and ID scan already give them; they guard what the change keeps), plan-replan-placement (today's plan appends the row and says so)

- 25e427a: `node --test --test-name-pattern=AC-03 test/check.test.ts`, from a worktree at 25e427a → 1 failing: check reports the history IDs M-005 and M-006 (AC-03; the D-04 fix of the other-ref part, gate 3)

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | spec/intent | plugin/skills/plan/SKILL.md:74 | prompt-contradiction: the Done-when item checked every row against index rows, so existing index rows, and a full row already above one (I-003: M-010 above M-011), failed it | fixed in 7c75b9e |
| F-02 | Medium | medium | no | spec/intent | plugin/skills/plan/SKILL.md:45 | plan-drift: the row rule left out "never above an index row" of D-01, so "among the full rows" let a new row go above an index row | fixed in 7c75b9e |
| F-03 | Low | high | no | simplicity | src/project.ts:161 | unneeded-code: `Project.plannedRows` had no caller after the status change | fixed in de14e5e |
| F-04 | Low | low | yes | spec/intent | plugin/skills/plan/SKILL.md:57 | prompt-ambiguity: "a `D-##` only when there was a real alternative" can read against the always-`D-##` drop rule | listed: the drop rule is the specific one, and plan-replan-drop grades the `D-##` |

## UAT log

- accepted: 2026-11-20 (on the unit tests and the 3 plan-replan evals; the interactive plan check of `testing.md` was not run)

## Learnings

- Under zsh, an unquoted `$cases` passes the whole list as one argument; the eval driver then finds no case. Run such a command through `bash -c`.
- The Stop hook blocks the turn's end while a background eval run goes (B-052, M-012), so the wait was a bounded foreground poll.
