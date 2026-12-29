# Review results

How the session of `build`, `quick`, and `uat` gets the results of its reviewers and verifiers, on top of `<plugin root>/references/review.md`: each such run reads it with that core, before the first review spawn. Each agent saves its full result with `specstral result add`, which checks the form and the quotes, numbers the findings, and knows a finding that comes back. `<plugin root>` is the folder that holds this `references/` folder.

## Goal

Each finding reaches `## Findings`, and the session reads one line of it, not the full text. Failure modes to avoid: a saved finding with no row; a missing result taken as a clean one; a brief that copies the text of a finding.

## Invariants

- Steps: the first review is the step `review-1`, and each later review of the unit counts on (`review-2`, `review-3`). In `uat`: `uat-1`, and on. Why: the list and a rerun go by step.
- The request of each reviewer and verifier names the absolute project folder, its full command line, and the absolute path of `<plugin root>/references/result-add.md`, with "save your result by this file, and return only the line that the command prints". Why: the agent starts with no context.
  - `specstral result add <ID> <step> reviewer '<lens set>'`, in a re-review with the IDs that it answers: `--checks F-01,F-04`.
  - `specstral result add <ID> <step> verifier <F-##> <any|reproduce|trace|spec>`.
- `<finding>` in a verifier's brief: only the absolute path of the finding file, `.specstral/.local/results/<ID>/F-##.md` in the project folder, with no word on the confidence. Why: the file leaves the confidence out.
- The list (a contract): when all agents of the step have ended, run `specstral result list <ID> <step>` once, and again after the verifiers. The list counts, not a message: an agent that it does not name has no result (`- Return shape` of `agents.md`). When that agent returned its full text, first hand the text in yourself, without the error, with the same command and a quoted heredoc. After a refusal for a quote, run it once more unchanged: this saves a reviewer's result, never a vote. Why: a lost result looks like a clean review.
- The lines:
  - `rejected: quote not found: <file:line>` is the result of that finding, with no verifier. `wrong citation:` rejects nothing.
  - `again:` a finding whose row says `fixed in` is open again; a `rejected` one stays rejected. A higher severity goes in its row. Why: a defect that comes back is not hidden, and nothing is checked twice.
  - `test: red` on a vote is a failing reproduction test.
  - `not read:`, `answer:`, and `other defect:` by `review.md`; `rotate:` gets its row by the `- Secrets in a session:` line of `start.md`.
- Rows: after the triage and before a fix agent starts, write one row per saved Medium, High, or Critical finding, a rejected one too, from its `finding:` line (a `|` in the text as `\|`). The result cell of a finding to fix stays empty until its fix. Open a finding or vote file only when the line is not enough, for example for the cited code of a rejection. Why: `specstral check` refuses a missing row, and a stop then loses nothing.
- A finding that no reviewer saved (a failed check, a verifier lead) gets the next number after the highest one in the record and in the results. Why: the command counts on from both.
- The brief of a fix agent names the results folder, the finding IDs, and the vote files that hold a reproduction test, never the full texts (a finding with no file: its row). Why: the agent reads the files.
- After a stop in the middle of a review: list its step (a refusal names the steps that have a result). Each line says `later commit: no`: start only the missing agents, in the same step. Else start the review again as the next step, and keep the saved findings in the triage. Why: a saved result holds only for the commit that its agent read.

## Done when

- Each agent of a step is in its list, or is an `Agent:` blocker, and each saved Medium, High, or Critical finding has its row.
