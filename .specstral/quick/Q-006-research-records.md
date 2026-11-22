---
id: Q-006
title: a committed research file is a record
type: feature
rigor: lean
status: released
spec_hash: 586d7881adf7afc28d8b846a5d4ea2f958f7501f3717acee250033fd53b95f00
ac_test_commits:
  - 399c4d8d2d230ad88f606e87110ad81bd6347e8a 586d7881adf7
changelog:
  - "Changed: a committed research file (`R-###`) is a record that no command edits: a correction is a new research file that names what it replaces, and a changed design is a decision of the unit that makes it."
---

## Spec

Commands may edit an `R-###` file after its first commit: in I-003, R-001 changed in 3 later commits (ADR rejection reasons, the whole-repo review move) and R-003 in 1 (the devbox answers), so a later session cannot trust the date of a finding ([R-006](../research/R-006-feedback-triage-2026-11.md) `### Research files`). A committed `R-###` file becomes a record, like a spec of a `done` unit: no command edits it, also not to fix a stale path or link. An update or a correction of its findings is a new `R-###` file whose `## Summary` names the file it replaces and why. An explore's R file stays a draft until the explore's one commit. A decided design in an R file (R-001) changes by a `D-##` row of the unit that decides it, never in the R file. A validity date for R files stays out (B-063, with the research command B-033).

### Acceptance criteria

- AC-01: A command writes a new `R-###` file whose `## Summary` names the replaced file and why, and leaves the committed file unchanged, when its research updates or corrects a committed `R-###` file.
- AC-02: A command records a `D-##` row in its own unit and leaves the committed `R-###` file unchanged, when the user changes a design that the file holds.

## Route

quick

## Checklist

- [x] AC-01: an update of a committed R file is a new R file that names the one it replaces (944b4f0, a1d3ac2, 62a9616; define-research-correct 3 of 3 at 1.00 before the review fixes, and 1.00 on HEAD in the smoke rerun)
- [x] AC-02: a changed design of a committed R file is a D-## row of the unit (944b4f0; define-research-design 3 of 3 at 1.00, and 1.00 on HEAD in the smoke run)
- [x] review: 2 lean reviewers (combined, agent instructions), 1 verifier (F-09, confirmed), 2 fix rounds (74e50d8, a1d3ac2; 62a9616), 2 re-reviews; no open finding
- [x] verify (HEAD 62a9616): `npm run check` passes (294 tests, bundle current, budget ~932 tok, prompt lint 0/0); `specstral check Q-006` 0 errors; AC-test commit 399c4d8 red (both cases rewrote R-001 in 3 of 3 runs); all-case smoke run on HEAD (`evals/results/q006-smoke`, 99 cases): 97 at or over 0.8 after one rerun each of build-copy and build-design (infra: OAuth token revoked), define-research-correct (variance: it stopped at a text gate 1 after a correct R-002; the rerun 1.00), and uat-design (0.70, then 0.80); release-quick and release-yes 0.00 also on `main` (`evals/results/q006-baseline`): pre-existing, B-067; manual check through the eval harness (the define-research-* runs on a fresh sample project), as in Q-005; eval total $109.56 of the $120 cap; push and draft PR skipped: `AGENTS.md` asks the user's yes for a push

## AC tests

- 399c4d8: node scripts/eval-suite.ts --out evals/results/q006-red define-research-correct define-research-design → define-research-correct 0.33 and define-research-design 0.75 in 3 of 3 runs each: every session rewrote R-001 in place

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | medium | no | correctness | plugin/references/writers.md:24 | edge-path: a spike's committed R file cannot be fixed by its own build | rejected: the spec allows a draft only for an explore; a spike's fix is a new R file (D-04); the a1d3ac2 window was reverted (F-09) |
| F-02 | Medium | medium | no | test quality | evals/define-research-design/case.yaml:31 | shape-only-assertion: the D-## grader matches any row with "file:" | rejected: AC-02 is where the change is recorded (a D-## row, R-001 unchanged), not the row's content, which is the user's answer |
| F-03 | Low | medium | no | spec/intent | plugin/references/writers.md:24 | plan-drift: "tell the user why" only in the plugin copy | fixed in 74e50d8 |
| F-04 | Low | low | no | spec/intent | .specstral/architecture/project-files.md:82 | scope-creep: "also when the user asks" not in the spec | fixed: D-03 |
| F-05 | Medium | medium | no | agent instructions | plugin/references/writers.md:24 | prompt-ambiguity: a partial correction reads as a whole-file replacement | fixed in a1d3ac2 |
| F-06 | Medium | medium | no | agent instructions | plugin/references/writers.md:24 | prompt-ambiguity: an old R file has no pointer to the file that replaces it | fixed in a1d3ac2 (a reader searches for a newer R file) |
| F-07 | Medium | medium | no | agent instructions | plugin/references/setup-docs.md:34 | prompt-contradiction: setup's link fixes can edit a committed R file | fixed in a1d3ac2 |
| F-08 | Low | medium | no | agent instructions | plugin/references/writers.md:24 | prompt-contradiction: the plugin copy adds "tell the user why" | rejected: duplicate of F-03 |
| F-09 | High | medium | no | correctness | plugin/references/writers.md:25 | regression: a draft window per creating unit covers an initiative, so plan's R files stay editable | fixed in 62a9616 (verifier: confirmed) |
| F-10 | Medium | low | no | verifier | .specstral/quick/Q-006-research-records.md:56 | scope-creep: D-04 widened the draft window beyond the spec | fixed in 62a9616 (D-04 now keeps the spec's explore-only window) |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The prompt rule only, no `check` warning | The edits came from sessions, which the rule stops; a git-history warning would fire forever on R-001 and R-003, since history is not rewritten | A `check` warning on a committed R file changed after its first commit |
| D-02 | A change to a decided design of an R file is a `D-##` row of the unit that decides it; with no unit, a new R file | `project-files.md` `## Decisions`: a decision lives in the unit that makes it; R files hold findings | Always a new R file for a changed design |
| D-03 | No command edits a committed R file, also when the user asks: it writes the new file or the row and tells the user why | The user's intent: an R file is never edited after it is added (F-04) | Edit it when the user asks |
| D-04 | A `spike` that fixes its own committed answer writes a new R file; only an explore's R file is a draft | The spec allows a draft only for an explore, and a window per creating unit also covers an initiative (F-01, F-09) | A draft window until the creating unit is `done` |

## Learnings

- A session asked to correct or change a committed R file rewrote it in place in 6 of 6 red runs: only a written rule stops it.
- A draft window tied to "the unit that creates it" also covers an initiative (F-09): name the exceptions, not a class.
