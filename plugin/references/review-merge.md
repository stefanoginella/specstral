# Review: groups of findings

What the session of `build`, `quick`, and `uat` does when a step of a unit review saved 2 or more findings that are not rejected for their quote, on top of `<plugin root>/references/review-results.md`; `<plugin root>` is the folder that holds this `references/` folder.

## Goal

A defect that several reviewers report in other words costs the verifiers and the fix of one finding, and each report keeps its number and its row. Failure modes to avoid: a verifier or a fix that starts before the groups are saved; a second `merger` in a step; a real defect rejected with a group that it does not belong to.

## Invariants

- When: every reviewer of the step has ended, an extra reviewer of unread files too, and you listed the step. Count its `finding:` lines without `rejected: quote not found`; an `again:` line does not count. With 2 or more, start one `merger`, also in a re-review and in a `uat` fix review, before the first verifier and the first fix, also a fix that you make yourself. With fewer, start none. Why: a finding that is saved after the groups is in none of them, and one finding has nothing to be grouped with.
- The brief of the `merger`: the absolute project folder, the command line `specstral result add <ID> <step> merger`, the absolute path of the results folder (`.specstral/.local/results/<ID>/` in the project folder), the absolute path of `<plugin root>/references/result-add.md` with the words that each reviewer gets (`review-results.md`), and in workspace mode the workspace path. Why: the agent starts with no context, and reads the findings itself.
- Its return is the line that the command printed, with the main finding of each group first: `saved: F-02 with F-11, F-24; F-13 with F-65`, or `saved: no groups`. After another return, list the step first (`- No usable result`). Join this line with the list that you have, and list the step again only after the verifiers. The main finding then has the highest confidence of its group, and is `pre-existing` only when each finding of the group is. Why: a second full list costs context, and one wrong mark would hide a defect of the unit.
- Verifiers of a group: only for its main finding, by the severity of that finding, with its file, which holds each text of the group. The other findings get none. Why: they are one defect.
- A vote whose `other defect:` starts with a number of the group, for example `F-11: Medium src/store.ts:44 "…": …`: that finding leaves the group, and so does each further number that this text calls another defect. In a panel, one such vote is enough. Give the finding its own verifiers in the same step, by its own severity, with its own file and number, then its own triage, result, and fix. It is no lead for the next re-review. Why: a wrong group hides a defect, and the verdict on the group says nothing about this finding.
- Triage a group once, as its main finding. Each other finding has a row too, also a Low one, from its own `finding:` line, with the result `the same defect as F-02` (the number of the main finding), written with the row; these rows are outside the limit of 5 Low rows. A Low main finding also gets its row. Why: a wrong group stays visible.
- The fix: the brief names every number of the group for one fix, with the vote files of the main finding. The re-review has each number in `--checks`. One that it finds open is open again on its own, with its own result. Why: the re-review can still find a wrong group.
- No usable result: the list has no `agent: merger` line after the `merger` ended, also after the hand-in of a full text that it returned (`review-resume.md`). Go on with every finding on its own, start no second `merger`, and write at once in the `review` item of the record that the step has no groups, for example `review (review-1: no groups, because the merger gave no result)`. Why: nothing is lost without groups, the review only costs more. This is the exception to `- Return shape` of `agents.md`.
- A rerun after a stop, once every reviewer of the step is saved:
  - The list has an `agent: merger` line: its groups hold, and no second `merger` starts. A finding whose line ends with `same defect as: F-02` is in the group of F-02.
  - No such line, no vote, each line says `later commit: no`, and the `review` item names no missing result: start the `merger`.
  - No such line, but a vote, a later commit, or a note of a missing result: go on with no groups, as above.
  Why: groups that come after a vote would change what the vote judged.

## Done when

- The step has a saved `merger` result, or the `review` item says why it has no groups.
- Each finding of a group has its row, and each one that a vote named as another defect has its own result.
