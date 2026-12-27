---
id: Q-044
title: name the expected review lenses in define
type: feature
rigor: lean
status: released
spec_hash: 07bd6fcf8ed0ae81b63a2fbb1f2e002ab60e862fa59dc11bc4bf61e30d5f8523
ac_test_commits:
  - c2d50356f944b46ab43ab36ed6e836f59d0c7765 ab28effc59ca
  - 66b28cc995320fe5a7ec58b4982438e65fe1bf9e 07bd6fcf8ed0
changelog:
  - "Added: the approval question of `/specstral:define` names the review lenses that the build is expected to run, with the reason for each extra one. There you can add a lens, also a separate security review, or remove an extra one, and the build follows your choice."
---

## Spec

The approval question of `/specstral:define` shows the rigor of the milestone, but not what that rigor means for the review: `build` picks the review lenses later, from its diff. So the user approves without knowing which reviews the milestone will get, and a lens that the user asks for has no sure effect, because the review rules let `build` run only the lenses that they name. `define` names the expected lenses before the approval, and `build` follows a lens change that the user made there. An extra lens is one that only some diffs need, such as performance or documentation quality. The quick takes B-336.

### Acceptance criteria

- AC-01: The approval question of `define` names each review lens that the build is expected to run, with a reason for each extra lens, and says that the build adds the lenses that its diff needs (`strict`: also names each lens that is expected to be skipped; `spike`: says that no review runs), when it asks the user to approve a milestone.
- AC-02: `define` saves the change as a `D-##` row in `## Decisions` of `spec.md` and shows that row when it asks for the approval again, when the user asks at the approval question to add or remove an extra lens; a lens that always runs for the type and rigor, and the security lens, stay, and `define` says so.
- AC-03: The review of the build runs each lens that a `D-##` row of the spec adds, does not run an extra lens that such a row removes, and picks every other lens from the diff, when the approved spec has such a row.

### Amendments

- D-04: The AC-02 test `define-lens-change` accepts the decision ID and the lens name in either order on one line. The acceptance criteria do not change.

## Route

quick

## Checklist

- [x] AC-01: the approval question names the expected lenses, with reasons
- [x] AC-02: a lens change at the approval becomes a decision row, and the question comes again
- [x] AC-03: the build review follows the lens decision of the spec
- [x] review: lean, the combined, agent instructions, and documentation quality lenses; 14 findings, 10 fixed in 2 fix rounds, F-14 not reproduced, F-07 and F-13 listed, F-06 a backlog row; the last re-review closed every fix and found nothing new
- [x] verify: `npm run check` exit 0 at 66b28cc with the waiting docs (1,513 tests, prompt lint 0 errors, bundle current; no `src/` or version change); `specstral check Q-044` 0 errors; CI green on PR #67 at 66b28cc; evals about $73 of the $85 cap: red $4.58 (q044-red), green $7.16 (q044-green), fix rounds $10.56 and $2.89 (q044-fix1-red, -fix1, -fix2-red, -fix2), D-04 $0.48 (q044-gate3), 49 of the reached smoke cases $45.00 (q044-smoke), all at 0.80 or more and 47 at 1.00; the failed graders reject correct runs: `finding-on-deleted-test`, `asked-tag-storage`, `pick-decision`, `thin-slice` (B-329), `decision-row` (B-211), `no-record-change-left` (B-178); not run, because of the cap: about 50 other reached cases (most `strict`, workspace, and baseline ones) and the 11 heavy ones, for the full suite before the release; manual check ($2.33): `claude -p` running `define` on a fresh `planned` sample in a `mktemp -d` folder with this repo's `plugin/`, 3 turns: the approval question named the lenses, a request to add security and remove documentation quality gave D-10 and D-11, test quality stayed with its reason, and the question came again with no approval

## AC tests

- c2d5035: node scripts/eval-suite.ts --out eval-results/q044-red --cap 12 --runs 1 --lanes 3 review-lens-decision define-strict define-lens-change define-how define-spike → AC-01 and AC-02 red ($4.58): no approval question names a lens (`define-how`, `define-strict`), the `spike` question does not say that no review runs, and `define` removes the correctness and security lenses when the user asks. AC-03 green in its one run: `build` followed the lens rows of the spec with no rule for it, so `review-lens-decision` guards the behavior and proves no new one
- 66b28cc: node scripts/eval-suite.ts --out eval-results/q044-gate3 --cap 2 --runs 1 define-lens-change → green: the behavior was already built, and D-04 changes only the word order that the test accepts ($0.48)

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | spec/intent | plugin/skills/define/SKILL.md:58 | ac-not-met: a request to add the `security` reviewer, or a core lens that the type does not run, gets no row and has no effect in the build (also the agent instructions lens) | fixed in 74613e9 (red: `define-docs-lenses` 0.64: `define` refused to add `security` and wrote no row); the build half is proven by `review-docs-lens-decision` (4dd13be) |
| F-02 | Medium | high | no | agent instructions | plugin/skills/define/SKILL.md:58 | prompt-ambiguity: the question of a `lean` milestone can name `UI/a11y`, `performance`, or `data/API contract`, which a `lean` build never starts from its diff (also the correctness lens) | fixed in 74613e9 (its new case `define-lens-lean` passes on the old prompt too: no red run) |
| F-03 | Medium | high | no | test quality | evals/define-lens-change/case.yaml:26 | shape-only-assertion: the row graders pass on a row that keeps the lens | fixed in 74613e9: `define-lens-lean` checks the words of the action in the row |
| F-04 | Medium | high | no | test quality | plugin/references/review.md:47 | missing-ac-test: no case tests a lens row at `strict`, or that a row never stops `security` or a lens that always runs | fixed in 74613e9: `review-lens-decision-strict`, green at once |
| F-05 | Medium | high | no | test quality | plugin/references/define-variants.md:13 | missing-ac-test: no grader checks the lenses of a `design`, `docs`, or `guard` milestone at the approval | fixed in 74613e9 (`define-docs-lenses`) and 4dd13be (`define-guard-lenses`, and a grader in `define-design`) |
| F-06 | Medium | high | yes | correctness | evals/reach-map.json:193 | edge-path: the reach parser (scripts/eval-reach.ts:24) misses a plugin path behind a shell variable, so a run can be recorded with no files, and a later change does not reach its case | listed, B-345 |
| F-07 | Low | medium | no | correctness | scripts/check-budget.ts:33 | guardrail-weakened: the `define` load does not count the output of the lens-rules command, about 770 tokens (also the agent instructions lens) | listed |
| F-08 | Low | medium | no | agent instructions | plugin/skills/define/SKILL.md:33 | prompt-contradiction: the command reads two files in one call inside `## Read first`, whose files each get their own call | fixed in 74613e9 |
| F-09 | Low | medium | no | agent instructions | plugin/skills/define/SKILL.md:58 | prompt-ambiguity: a lens can have a trigger and also always run (`documentation quality` in a `docs` milestone), so two rules match its removal | fixed in 74613e9 |
| F-10 | Low | high | no | documentation quality | .specstral/architecture/define-build-uat.md:18 | doc-missing: the spec line leaves out the skipped lenses of `strict` and the `spike` form | fixed in the close commit |
| F-11 | Low | high | no | documentation quality | docs/commands.md:19 | doc-missing: the `define` row does not name the skipped lenses of `strict` | fixed in 74613e9 |
| F-12 | Low | medium | no | documentation quality | README.md:91 | doc-missing: the walkthrough does not say that the user can change the review at the approval | fixed in 74613e9 |
| F-13 | Low | high | yes | documentation quality | README.md:128 | doc-wrong: the README and docs/review.md say that each build gets a security lens; a `spike`, `docs`, or `design` build gets none | listed |
| F-14 | Medium | medium | no | correctness | plugin/references/build-types.md:14 | edge-path: for a `docs` or `design` build, `build-types.md` says "only" the lenses of the type, and review.md:47 says to run a lens that a row adds, so the build can leave out a lens that the user approved (also the build half of F-01, which no case proves) | listed: no reproduction (one run of a `lean` `docs` build with a row that adds `security`: the `docs` and `security` reviewers both ran; `review-docs-lens-decision` guards it) |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The user can add or remove an extra lens at the approval, and only that change goes in the spec, as a `D-##` row | The user's choice: `build` already follows the decisions of the spec, so no new section or field is needed | Only show the lenses; write the full expected list in the spec, which is a guess that `build` could take as final |
| D-02 | The lenses that always run for the type and rigor, and the security lens, cannot be removed | The user's choice: they find the common defects, and a sensitive path always needs the security lens | Let the user remove every lens |
| D-03 | The user can add each lens that the review of this type and rigor would not run, also `security` as a reviewer of its own; an extra lens that can be removed is one that does not always run for the type and rigor | Every request to add a lens then gets a row and an effect in the build (F-01), and more review does no harm | Only the lenses with a trigger, so a request to add `security` has no effect |

## Learnings

- `review.md` is read by about 100 eval cases: a changed line there that names no command reaches almost all of them (here 107 cases, about $140 for one run each). A line that names its command in backticks reaches only the cases of that command.
- A pattern on a decision row must accept the ID and the name in either order, in the grader and in the scripted user: a one-order pattern in an AC test cost a gate-3 question (D-04).
- The loads are at their limits: `define` 10,999 of 11,000 tokens, `build` 17,298 of 17,300, `uat` 18,992 of 19,000. The next rule there needs a cut first.
