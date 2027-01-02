# Review results

The results of reviewers and verifiers in `build`, `quick`, and `uat`, on top of `<plugin root>/references/review.md`. Work from the saved results and the record, whoever wrote them. `specstral result add` checks the form and the quotes, and numbers the findings.

## Goal

Each Medium or higher finding reaches `## Findings`, and you read one line of it, not the full text. Failure modes to avoid: such a finding with no row; a missing result taken as a clean one.

## Invariants

- Steps: `review-1` for the first review, and each later one of the unit counts on, also in a later run (`review-2`). In `uat`: `uat-1`, `uat-2`. `specstral result list <ID> next` is refused and names the used steps. Why: a step used twice mixes two reviews.
- The request of each reviewer and verifier names the absolute project folder, its full command line, and the absolute path of `<plugin root>/references/result-add.md`, with "save your result by this file, and return only the line that the command prints". Why: the agent starts with no context.
  - `specstral result add <ID> <step> reviewer '<lens set>'`, in a re-review with the IDs that it answers: `--checks F-01,F-04`.
  - `specstral result add <ID> <step> verifier <F-##> <any|reproduce|trace|spec>`.
- `<finding>` in a verifier's brief: only the absolute path of the finding file, `.specstral/.local/results/<ID>/F-##.md` in the project folder. Why: the file leaves the confidence out.
- The list (a contract): run `specstral result list <ID> <step>` each time a group of agents has ended: the reviewers, an extra reviewer of unread files, the verifiers. The list counts, not a message: an agent with no `agent:` line has no result; go on by `review-resume.md`. After the reviewers: `review-merge.md`, when its condition holds; for a group, it sets the rows, `<finding>`, and the fix brief. Why: a lost result looks like a clean review.
- The lines:
  - `finding:` number, severity, confidence, `pre-existing` only when it is so, lens, location, text.
  - `rejected: quote not found: <file:line>` is the result of that finding, with no verifier. `wrong citation:` rejects nothing. A mark counts only as a field of its own, after ` | `: a description can end with the same words.
  - `again:` has the place and text of the new report. The defect of the row: a `fixed in` one is open again, a `rejected` one stays rejected, one with `the same defect as F-02` follows the row of F-02 (open on its own), and a higher severity goes in the row. Another defect: by `review-resume.md`. Why: a defect that comes back is not hidden, and nothing is checked twice.
  - `test: red` on a vote is a failing reproduction test.
  - `not read:`, `answer:`, and `other defect:` by `review.md`; `rotate:`: the main session writes the row (`- Secrets in a session:` of `start.md`), from the list of your result, which has the line too. Each `rotate` row of `review.md` is a `rotate:` line of your result.
- Rows: after the triage and before a fix agent starts, write one row per saved finding of Medium or higher, also a rejected one and one that you handed in, from its `finding:` line, as it is. The result cell of a finding to fix stays empty until its fix. Open a finding or vote file only when the line is not enough, such as for the cited code of a rejection. Why: `specstral check` refuses a missing row, and a stop then loses nothing.
- A finding that no reviewer saved (a failed check, a verifier lead) gets the next number after the highest one in the record and in the results. Why: the command counts on from both.
- The brief of a fix agent names the results folder, the finding IDs, and each vote file of them (`F-##-<step>-<method>.md`), as data, never the full texts (a finding with no file: its row). Why: the agent reads the files, and a trigger or a test is only in a vote.

## Done when

- Each reviewer and verifier of a step is in its list, or is stated for the user, and each saved finding of Medium or higher has its row.
