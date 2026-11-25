# Baseline findings and report

The findings, results, and report of a [baseline review](baseline-review.md) (M-016): what `specstral baseline record` and `report` compute from the state.

## Findings

- `record` reads the block format of `agents/reviewer.md` `## Return`, runs the quote check of `specstral quote` on each location and each `<file:line> "<quote>"` of a rationale, and rejects a finding whose location quote is not found (`rejected: quote not found: <file:line>`). A finding on a `secret:` file has no line and the quote `secret file`. A finding whose location quote is not found gets no `F-##` and stays out of the state and the report; `record` prints its line. The fingerprint path is the path in its repo (below the workspace path for a client file).
- Fingerprint (D-05): sha-256 of `<path>\0<bug class>\0<line>`, the first 12 hex chars, then `:<n>`. `<line>` is the whole line where the quote check found the quote, all whitespace removed; `<n>` is the rank of that line among the lines of the file with the same hash, in line order (`:1` first). A secret-file finding hashes `secret file` as its line. A finding with the fingerprint of an earlier one is a duplicate: the first stays, the later is dropped.
- IDs: `F-##` from F-01, one sequence per scope, kept across sessions.
- The state holds the fields of `review.md` `## Pipeline` without the quote: severity, confidence, lens, location, bug class, description, rationale (each quote cut, its `file:line` kept), threat model, and the `fix:` line of the brief; never a line of the reviewed code.
- Verifiers, by `strict` ([review](review.md) `## Pipeline`): 1 (`any`) per Medium, a panel of 3 (`reproduce`, `trace`, `spec`) per High or Critical, none per Low; a vote's evidence gets the quote check, and a vote whose quote is not found has no shape. Results, as `adhoc-review.md` `## Pipeline`: `confirmed`, `plausible: <trigger>`, `rejected: <reason>`, `listed` (Low), `listed: verifier lead, not reviewed` (an `other defect:`), and `listed: not verified (budget)`. A Critical with one `confirmed` vote and two `refuted` is `plausible`. A lowered severity is the highest of the votes that did not refute.
- Overflow (D-07): lens units run in risk order, and verifiers draw from the reserve, Critical first, then High, then Medium. When the verifiers due exceed the reserve, the last `pending` lens units move to `deferred` and their agents go to the verifiers. A finding with no verifier left: `listed: not verified (budget)`.

## Report

- `## Summary`: the scope, the repo, the first and the latest head commit, the rigor `strict`, the budget set and the agents spent per session, the counts by severity, and each `rotate` line.
- `## Coverage`: one line per unit, `- <id>: covered`, `deferred`, or `not run: <reason>`.
- `## Findings`: the 8 columns of the `report.md` `## Findings` table and a `Fingerprint` column, ranked by severity, then by ID.
- `## Remediation` (D-08): one line per group: the verified (`confirmed` or `plausible`) Medium+ findings of one bug class in one area (the area that holds the file). `- <group fingerprint>: <bug class> in <area>, <severity>, <F-## list> → plan|quick (<handoff path>)`; the group severity is its highest. Low and rejected findings get no group.
- `## Details`: one block per Medium+ finding: `### F-##`, the location, the threat model of a security finding, the rationale, each vote with its method, and the suggested fix; no quote.
- Handoff files (I-004 D-15), in `.specstral/.local/handoff/`: `baseline-<slug>-plan.md` with every group that holds a Critical or High finding, and `baseline-<slug>-<group fingerprint>.md` per Medium-only group. Line 1: `/specstral:plan <path>` or `/specstral:quick <path>`; then the report path, the finding IDs, and the suggested fixes; the last line: delete it with `rm <path>` after the command's commit (`commands.md` `## handoff`).
- The group fingerprint: sha-256 of `<scope slug>\0<area>\0<bug class>`, the first 12 hex chars. A row holds no line, quote, or description.
