# Review: hand-in, rerun, and another defect

What you do in `build`, `quick`, and `uat` when an agent did not save its result (also one of `worker-results.md`), when a review stopped in the middle, and when an `again:` line shows another defect than the row of its number, on top of `review-results.md`.

## Goal

Each result that an agent returned is saved, and a rerun does only the work that is missing. Failure modes to avoid: an agent started again while its full text is at hand; a full review in place of the re-review of a fix; a finding of an earlier session that is in no list; a lost vote on another defect.

## Invariants

- Hand-in: an agent that the list does not name, and whose full text you have. First, before a row or another agent, run the command line of its brief yourself, with that text on stdin, without the error after it, by the `- Save` line of `result-add.md`. Why: an agent text can hold a line that ends the heredoc, and the shell would run the rest.
  - A refusal for a quote: run it once more unchanged. This saves the result of a reviewer, never a vote. Why: a vote with a wrong quote is no evidence.
  - Another refusal: do the repair that `specstral result list <ID> <step>` or `specstral check <ID>` names, then hand in again. An `answer` that is `not in --checks`: correct `--checks`. A wrong form or commit: by the `- A refusal` line of `result-add.md`.
  - No text, or no hand-in that is saved: by `- Return shape` of `agents.md`.
- A handoff file that holds the full text of a reviewer, a `merger`, or a verifier: hand it in first, in this order and in its step (the first review: `review-1`), before you list a step or start an agent. Why: an earlier version saved no result, and a new reviewer can miss a finding.
- A rerun after a stop: list the last review step that has a result. The `lead-` and `explore-` steps and those of `worker-results.md` are no review steps. Only its reviewers and verifiers decide the step: a missing `merger` result leaves no step incomplete. A later commit of only the record and the waiting docs, as at a stop, counts as none. The first line that fits:
  - Each line says `later commit: no`: start only the missing agents, in the same step. Then go on with each finding that has no row or no result, or whose answer is now in the record.
  - Every reviewer and verifier of the step is there, and the only later commit of the unit is the fix commit of its findings (its message names them): the re-review of that fix is next, as the next step.
  - Each of them is there, and each later commit is code after an answer of the user, a fix of verify, or the late code that the `review` item names: a re-review of only that code, as the next step (an item with `first review`: by `- Lenses` of `review.md`).
  - Else: the whole review again, as the next step, with the saved findings in the triage. Why: a saved result holds only for the commit that its agent read.
- An `again:` line of another defect than its row (the line shows F-01, the new defect becomes F-07): it is a new finding, and the row F-01 stays as it is. Why: the command compares only the file, the bug class, and the line.
  - Write the row F-07 before the next agent starts; its text ends with `(again: F-01)`. Why: no later agent then gets that number.
  - Its verifiers, by `review.md`: `<finding>` is the path of `F-01.md`, with the words "judge only the report of the step <step> in this file", and the command line is `specstral result add <ID> <step> verifier F-01 <method>`, in the step of the `again:` line. Why: F-07 has no finding file, so the command refuses its vote.
  - When F-01 came first in the same step, one vote per method judges both reports: the brief then says "judge each report of F-01 in this file, and give the verdict of each one in `evidence:`; `verdict:` is the one of the first report", and you read that vote file for the row F-07. Why: a method counts once per step and number.
  - When F-01 came in an earlier step, each vote on F-01 in this step counts only for F-07. A fix agent gets for F-07 its row, `F-01.md` with the step of the report, and those vote files.

## Done when

- Each returned text is saved, or its agent is stated for the user (not a `merger`: `review-merge.md`), and the review goes on in the step that this file names.
- Each other defect of an `again:` line has its own row, with the votes of its step.
