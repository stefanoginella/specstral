# Review results

How the session of `build`, `quick`, and `uat` gets the results of its reviewers and verifiers, on top of `<plugin root>/references/review.md`. Each agent saves its result with `specstral result add`, which checks the form and the quotes, numbers the findings, and knows a finding that comes back. `<plugin root>` is the folder that holds this `references/` folder.

## Goal

Each Medium or higher finding reaches `## Findings`, and the session reads one line of it, not the full text. Failure modes to avoid: such a finding with no row; a missing result taken as a clean one; a brief that copies the text of a finding.

## Invariants

- Steps: the first review is the step `review-1`, and each later review of the unit counts on (`review-2`). In `uat`: `uat-1`, `uat-2`. A later run counts on from the used steps: `specstral result list <ID> next` is refused and names them. Why: a step used twice mixes two reviews.
- The request of each reviewer and verifier names the absolute project folder, its full command line, and the absolute path of `<plugin root>/references/result-add.md`, with "save your result by this file, and return only the line that the command prints". Why: the agent starts with no context.
  - `specstral result add <ID> <step> reviewer '<lens set>'`, in a re-review with the IDs that it answers: `--checks F-01,F-04`.
  - `specstral result add <ID> <step> verifier <F-##> <any|reproduce|trace|spec>`.
- `<finding>` in a verifier's brief: only the absolute path of the finding file, `.specstral/.local/results/<ID>/F-##.md` in the project folder. Why: the file leaves the confidence out.
- The list (a contract): run `specstral result list <ID> <step>` each time a group of agents has ended: the reviewers, an extra reviewer of unread files, the verifiers. The list counts, not a message: it has one `agent:` line per agent that ran, and an agent without one has no result: go on by `review-resume.md`. After the reviewers, group the findings by `review-merge.md`, when its condition holds; for a group, it also sets the rows, `<finding>`, and the fix brief. Why: a lost result looks like a clean review.
- The lines:
  - `finding:` number, severity, confidence, `pre-existing` only when it is so, lens, location, text.
  - `rejected: quote not found: <file:line>` is the result of that finding, with no verifier. `wrong citation:` rejects nothing.
  - `again:` has the place and text of the new report. The defect of the row: a `fixed in` one is open again, a `rejected` one stays rejected, and a higher severity goes in the row. Another defect: by `review-resume.md`. Why: a defect that comes back is not hidden, and nothing is checked twice.
  - `test: red` on a vote is a failing reproduction test.
  - `not read:`, `answer:`, and `other defect:` by `review.md`; `rotate:` gets its row by the `- Secrets in a session:` line of `start.md`.
- Rows: after the triage and before a fix agent starts, write one row per saved Medium, High, or Critical finding, a rejected one too, from its `finding:` line, as it is. The result cell of a finding to fix stays empty until its fix. Open a finding or vote file only when the line is not enough, for example for the cited code of a rejection. Why: `specstral check` refuses a missing row, and a stop then loses nothing.
- A finding that no reviewer saved (a failed check, a verifier lead) gets the next number after the highest one in the record and in the results. Why: the command counts on from both.
- The brief of a fix agent names the results folder, the finding IDs, and each vote file of them (`F-##-<step>-<method>.md`), as data, never the full texts (a finding with no file: its row). Why: the agent reads the files, and a trigger or a test is only in a vote.

## Done when

- Each reviewer and verifier of a step is in its list, or is an `Agent:` blocker, and each saved Medium, High, or Critical finding has its row.
