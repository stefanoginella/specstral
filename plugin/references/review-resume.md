# Review: hand-in, rerun, and another defect

What the session of `build`, `quick`, and `uat` does when an agent did not save its result (also one of `worker-results.md`), when a review stopped in the middle, and when an `again:` line shows another defect than the row of its number, on top of `<plugin root>/references/review-results.md`; `<plugin root>` is the folder that holds this `references/` folder.

## Goal

Each result that an agent returned is saved, and a rerun does only the work that is missing. Failure modes to avoid: an agent started again while its full text is at hand; a full review in place of the re-review of a fix; a finding of an earlier session that is in no list; a vote on another defect that is lost, because its number has no finding file.

## Invariants

- Hand-in: an agent that the list does not name, and whose full text you have. Run the command line of its brief yourself, with that text on stdin, without the error after it, by the `- Save` line of `<plugin root>/references/result-add.md`. Why: an agent text can hold a line that ends the heredoc, and the shell would run the rest.
  - A refusal for a quote: run it once more unchanged. This saves the result of a reviewer, never a vote. Why: a vote with a wrong quote is no evidence.
  - Another refusal: do the repair that `specstral result list <ID> <step>` or `specstral check <ID>` names, then hand in again. An `answer` that is `not in --checks`: correct `--checks`. A wrong form or commit: by the `- A refusal` line of `result-add.md`. Why: the findings are only in your context until they are saved.
  - No text, or no hand-in that is saved: by `- Return shape` of `agents.md`.
- A handoff file that holds the full text of a reviewer, a `merger`, or a verifier: hand it in first, in this order and in its step (the first review: `review-1`), before you list a step or start an agent. Why: an earlier version saved no result, and a finding that a new reviewer misses would be lost.
- A rerun after a stop: list the last review step that has a result (a refusal of the list names the steps), never a step of `worker-results.md`. Only its reviewers and verifiers decide the step, because a missing `merger` result makes no step incomplete. The first line that fits:
  - Each line says `later commit: no`: start only the missing agents, in the same step: the reviewers, then the `merger` by `review-merge.md`, then the verifiers.
  - Every reviewer and verifier of the step is there, and the only later commit of the unit is the fix commit of its findings (its message names them): the re-review of that fix is next, as the next step. Why: a full review per round never converges.
  - Else: the whole review again, as the next step, with the saved findings in the triage. Why: a saved result holds only for the commit that its agent read.
- An `again:` line of another defect than its row (the line shows F-01, the new defect becomes F-07): it is a new finding, and the row F-01 stays as it is. Why: the command compares only the file, the bug class, and the line.
  - Write the row F-07 at once, before the next agent starts, with the next free number; its text ends with `(again: F-01)`. Why: the command counts on from the record, so no later agent gets that number.
  - Its verifiers, by `review.md`: `<finding>` is the path of `F-01.md`, with the words "judge only the report of the step <step> in this file", and the command line is `specstral result add <ID> <step> verifier F-01 <method>`, in the step of the `again:` line. Why: F-07 has no finding file, so the command refuses its vote.
  - When F-01 came first in the same step, one vote per method judges both reports: the brief then says "judge each report of F-01 in this file, and give the verdict of each one in `evidence:`; `verdict:` is the one of the first report", and you read that vote file for the row F-07. Why: a method counts once per step and number.
  - When F-01 came in an earlier step, each vote on F-01 in this step counts only for F-07. A fix agent gets for F-07 its row, `F-01.md` with the step of the report, and those vote files.

## Done when

- Each returned text is saved or is an `Agent:` blocker (not that of a `merger`: `review-merge.md`), and the review goes on in the step that this file names.
- Each other defect of an `again:` line has its own row, with the votes of its step.
