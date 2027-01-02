---
id: M-049
title: finding merge
type: feature
rigor: strict
uat: no
status: done
spec_hash: 05ee06fb6eb15dba5a643b26b870ba487023c7795e9184cf7b76cfa941b41fd2
ac_test_commits:
  - 0635ef8cc88847eddd403253f6793927fa0ff949 7b6e141950df
  - 2be653e2c3273b0dddf4fc0c0c4b4e0e776ab457 d36a73ab0300
  - c2afd3fa2eccedcfe360194bd37206509182f61a 1fc31d241fcc
  - 598245ac93ce792f8e1cdd9b4ecccda0c36ddb44 85c78d9c56d5
  - 723ca2a2c7fc163258d168c3d03ca3de12d61231 05ee06fb6eb1
---

## Goal

Several reviewers often report the same defect in other words. `specstral result add` finds only exact repeats, so each reworded copy costs its own verifier, or the main session compares the texts by hand. After this milestone, a new agent, the `merger`, groups the findings of a review step that describe the same defect, and the command joins each group. One defect then costs the verifiers and the fix of one finding. Each original text stays, and findings stay apart when the `merger` is not sure. It is for users whose reviews in `build`, `quick`, and `uat` cost too many agents and fill the main session, at the same quality of the review.

## Scope

- A new agent `merger` for the first reviews, the re-reviews, and the `uat` fix reviews of `build`, `quick`, and `uat`, at both rigors, also in workspace mode.
- When findings belong together: the same trigger, the same wrong behavior, and one code change that fixes them all, also when they name different files. The same mistake in several places is not one group. When it is not sure, the `merger` leaves them apart.
- `specstral result add <ID> <step> merger`: saves the groups. `specstral result list` and the finding files show them.
- The verifiers, the fix, the re-review, and the rows of a group.
- The ways out: a group that holds two different defects, a `merger` with no usable result, and a review that stopped in the middle.
- One measured run of the `merger` on the findings of the first review of M-048 (122 findings), compared with the groups that its session made by hand (M-048 `report.md` D-19). The report names each missed and each wrong group.
- The spec and the plugin prompts of this flow, changed together (I-010 `## Approach`).

## Out of scope

- The triage: the session still decides about each defect.
- `/specstral:review` and the baseline review (I-010 D-04; B-284 for the baseline review).
- Groups with findings of an earlier step (D-03). An exact repeat of an earlier finding keeps its number, as before.
- Findings that have no saved result: a failed check, a lead of a verifier, or another defect behind an `again:` line.
- A command that undoes a group. The files and the row of each finding stay, so the session can treat a finding alone.
- The blockers F-128 and F-129 of M-048.
- Briefs that the CLI writes: M-051.

## Acceptance criteria

- AC-01: `specstral result add <ID> <step> merger` saves the groups and prints one line that names each group with its main finding first (`saved: F-02 with F-11, F-24; F-13 with F-65`), or `saved: no groups`, when stdin holds one line per group (`group: F-02, F-11, F-24`), or `No groups.`; the main finding is the one with the highest severity, and of equal ones the one with the lowest number.
- AC-02: `specstral result add <ID> <step> merger` exits with code 1, saves nothing, and names each problem, when a line has another form, a group has fewer than 2 findings, a finding is in two groups or twice in one, a number is no finding that this step saved first, a finding is rejected for its quote, stdin holds both groups and `No groups.` or neither of them, or the step already has a saved `merger` result or a saved vote.
- AC-03: The file of the main finding holds the full text of each finding of its group, each under its own number, and still no confidence of a reviewer, and the file of each other finding stays with its own text, when the groups are saved.
- AC-04: `specstral result list <ID> <step>` shows the `merger` among the agents, shows the main finding with the highest confidence of its group and as `pre-existing` only when every finding of the group is, and ends the line of each other finding with `same defect as: F-02`, when the step has saved groups; a step with no `merger` result prints the same lines as before.
- AC-05: In `build`, `quick`, and `uat`, exactly one `merger` starts, after every reviewer of the step has ended and before the first verifier and the first fix, when the step saved 2 or more findings that are not rejected for their quote; none starts, when it saved fewer.
- AC-06: Two findings of different reviewers that describe the same defect in other words get the verifiers of one finding: they get the file of the main finding, and the other finding gets no verifier.
- AC-07: Two findings with the same bug class in the same function stay apart, and each one gets its own verifier and its own result, when they describe different defects.
- AC-08: `## Findings` has a row for each finding of a group, and the result of each one but the main finding is `the same defect as F-##`, when the group is handled as one defect.
- AC-09: The brief of the fix agent names every finding of the group for one fix, and the re-review answers for each of them by its number, when a group is fixed.
- AC-10: A finding of a group gets its own verifiers and its own result in `## Findings`, when a verifier of the group names it as another defect; a verifier refutes a group only when its evidence refutes every text of it that it does not name as another defect.
- AC-11: The review goes on with every finding on its own, no finding gets lost, and the `review` item of the report says that the step has no groups because the `merger` gave no result, when the `merger` saved nothing.
- AC-12: A rerun after a stop uses the saved groups and starts no second `merger` in that step; it starts the `merger`, when every reviewer of the step is saved but no `merger` result and no vote is, and no commit came after the saved results.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A new agent `merger`, in its own agent file, groups the findings. The limit of 1,100 tokens for the always-loaded text stays: the descriptions of the other agents get shorter | The user's choice in batch 1: grouping is not collecting facts, and M-052 changes the `explorer` too | The `explorer` with a new reference file, whose own rules contradict this job; the `reviewer`, which loads about 8,100 tokens of other rules |
| D-02 | The `merger` gets the role of the unit: `lean` in a `lean` unit, `strict` in a `strict` one | The user's choice in batch 1: a strict review has the most findings and the most to lose | Always `lean`; always `mechanical`, with more wrong or missed groups |
| D-03 | Only findings of the same review step are grouped | The user's choice in batch 1: a new report never disappears behind a finding that was rejected or fixed before | Also earlier findings; earlier ones that were not rejected |
| D-04 | Each finding of a group keeps its own row in `## Findings`, with the result `the same defect as F-##` | The user's choice in batch 1: the rule `finding-row` stays as it is, and a wrong group stays visible | One row per group, which changes that rule and an AC of M-048 |
| D-05 | Findings are the same defect when one code change fixes them all, with the same trigger and the same wrong behavior, also in different files | The user's choice in batch 2: F-01 and F-72 of M-048 were one defect in two files. A benchmark of Martian also asks for one shared fix (github.com/withmartian/code-review-benchmark, 2026-12-15) | Only in the same file, as a review tool of Trail of Bits does (github.com/trailofbits/skills, 2026-06-30); also the same mistake in several places, as openqodex does (its pull request 670, 2026-12-28) |
| D-06 | A verifier judges each text of a group and names one that is another defect; the session then treats that finding alone. After a fix, the re-review answers for each finding | The user's choice in batch 2: two later steps can still find a wrong group. No source that was found measures how often such groups are wrong (search of 2026-12-30) | Only the re-review checks it, which loses the other defect when the main text is refuted; High and Critical findings are never grouped |
| D-07 | With no usable result of the `merger`, the review goes on with no groups, and the report says so | The user's choice in batch 2: nothing is lost without groups, the review only costs more. The benchmark of Martian does the same after 3 failures | One more `merger`; one more, then an `Agent:` blocker |
| D-08 | The `merger` hands in its groups with `specstral result add <ID> <step> merger`, on stdin | The user's choice in batch 2: it follows M-048 D-01, and `result list` shows whether the `merger` ran | A third action, `specstral result merge`, with the groups as arguments |
| D-09 | No `merger` starts when a step saved fewer than 2 findings that can be grouped. This makes I-010 D-09 (after every review that returned findings) narrower | One finding has nothing to be grouped with, and an agent costs a fresh context. Shown to the user at gate 1 | A `merger` also for one finding |

## Amendments

- D-13: four tests of older units take the new agent file and the new vote form: the tests of M-014.AC-08 and M-019.AC-08 count 9 files with the `- Workspace:` line, the test of Q-036.AC-04 compares the sizes of the 7 older agents and checks the limit of each agent, and the test of M-040.AC-03 knows the number of a finding in `other defect:` of `verifier.md`; the texts of these ACs and of the ACs of this milestone stay (no question asked: D-01 and D-06 ask for the new file and the new form, and each rule still holds for each agent file; not taken: the `merger` without the shared lines, or the form in no agent file).
- D-15: the test of M-040.AC-03 is back as approved, and `verifier.md` holds the number of a finding outside its `## Return`; this undoes the part of D-13 on M-040.AC-03 (no question asked: that AC asks for the old `## Return` word for word, F-39; not taken: a new AC that supersedes it).
- D-16: AC-02 is stricter: the command also refuses groups for a step with a saved vote (no question asked: AC-12 already forbids a `merger` then, and the refusal needs no paid eval run, F-47; not taken: a new eval case for this state).
- D-17: the graders and the saved findings of the `review-merge-*` cases are corrected and cover more, a new case `review-merge-open-answer` covers a finding of a group that the re-review finds open, and new CLI tests cover missed edges; the texts of the ACs stay (no question asked: the approved text already asks for what they check, F-43 to F-46, F-48 to F-50, F-53, F-55 to F-57, F-59, F-61 to F-63, F-65 to F-67; not taken: one more case for each of F-64, F-68, and F-69).
- D-18: the test of M-048.AC-12 and its eval case `review-result-later-commit` have a second saved finding, and the case checks that no `merger` starts for a step with a later commit; the text of that AC stays (no question asked: the test asks for more than before, and AC-12 of this milestone asks for the new check, F-47 and F-71; not taken: a new eval case).
- D-19: in the case `review-merge-wrong-group`, each verifier of the panel that refutes the group has to name the two other real defects in its own vote; before, one vote was enough for all three (no question asked: AC-10 is about each verifier, F-70; not taken: a Medium main finding with one verifier, which has no panel).
- D-20: AC-10 lets a verifier refute a group when its evidence refutes every text that it does not name as another defect; before, it had to refute every text (the user said yes).
