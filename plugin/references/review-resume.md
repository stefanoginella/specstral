# Review: hand-in and rerun

What the session of `build`, `quick`, and `uat` does when an agent of a review did not save its result, and when a review stopped in the middle, on top of `<plugin root>/references/review-results.md`; `<plugin root>` is the folder that holds this `references/` folder.

## Goal

Each result that an agent returned is saved, and a rerun does only the work that is missing. Failure modes to avoid: an agent started again while its full text is at hand; a full review in place of the re-review of a fix; a finding of an earlier session that is in no list.

## Invariants

- Hand-in: an agent that the list does not name, and whose full text you have. Run the command line of its brief yourself, with that text on stdin, without the error after it, by the `- Save` line of `<plugin root>/references/result-add.md` (it says how to choose the delimiter). Why: an agent text can hold a line that ends the heredoc, and the shell would run the rest.
  - A refusal for a quote: run it once more unchanged. This saves the result of a reviewer, never a vote. Why: a vote with a wrong quote is no evidence.
  - Another refusal: do the repair that `specstral result list <ID> <step>` or `specstral check <ID>` names, then hand in again. An `answer` that is `not in --checks`: correct `--checks`. Why: the findings are only in your context until they are saved.
  - No text, or no hand-in that is saved: by `- Return shape` of `agents.md`.
- A handoff file that holds the full text of a reviewer or a verifier: hand it in first, in its step (the first review: `review-1`), before you list a step or start an agent. Why: an earlier version saved no result, and a finding that a new reviewer misses would be lost.
- A rerun after a stop: list the last step that has a result (a refusal of the list names the steps). The first line that fits:
  - Each line says `later commit: no`: start only the missing agents, in the same step.
  - Every agent of the step is there, and the only later commit of the unit is the fix commit of its findings (its message names them): the re-review of that fix is next, as the next step. Why: a full review per round never converges.
  - Else: the whole review again, as the next step, with the saved findings in the triage. Why: a saved result holds only for the commit that its agent read.

## Done when

- Each returned text is saved or is an `Agent:` blocker, and the review goes on in the step that this file names.
