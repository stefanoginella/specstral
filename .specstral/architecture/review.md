# Review

`build`, `uat` fixes, `quick`, and the ad-hoc `review` command ([ad-hoc review](adhoc-review.md)) use the review reference file. The whole-repo mode, `/specstral:review --baseline`: [baseline review](baseline-review.md).

- Security audit tools of the host (for example `/security-review`, or a whole-repo security audit skill) are optional. The user runs them by hand; Specstral never calls them. Why: the security lens does the same job on each diff (`## Lenses`). A brownfield project gets its baseline from `/specstral:review --baseline`; the report of a host audit tool goes to `plan` as input, and `plan` reads it as data (`principles.md` `## Safety`).

## Lenses

All lenses are read-only. They run the project only through its test suite, or by the temporary-home rule of `principles.md` `## Safety`. Verifiers follow the same rules.

- The core lenses: spec/intent, correctness, security, simplicity, test quality. The other lenses, each with a trigger: performance, UI/a11y, data/API contract, agent instructions, documentation quality. The triggers: `plugin/references/review.md` `## Invariants` (`- Lenses`); each lens's classes, method, and skips: `plugin/agents/reviewer.md` `## Lenses`; the test criteria: `acceptance-and-tests.md` `## Test design`.
- Lenses skip what lint, type checks, or CI already catch.

## Lens selection

The lens sets by rigor and unit type (`lean`: one combined lens, plus the security, agent instructions, and documentation quality lenses by their triggers; `strict`: one agent per lens; `design`, `docs`, and `guard` units: their own sets), the mutation run of the `strict` test quality lens, and their whys: `plugin/references/review.md` `## Invariants` (`- Lenses`: the `lean` sets and the triggers), `plugin/references/review-strict.md` `## Invariants` (the `strict` sets), `plugin/references/build-types.md` `## Invariants` (the `design`, `docs`, and `guard` sets), and `plugin/agents/reviewer.md` `## Lenses` (M-036, M-037).

- `strict`: each skipped lens goes in `report.md` with a one-line reason.
- A `D-##` row of the approved milestone spec that adds a lens or removes an extra one (`define-build-uat.md` `## define`) holds in the review of its `build`, and the diff decides every other lens (Q-044): `plugin/references/review.md` `## Invariants` (`- Lenses`). A re-review, a `uat` fix review, and an ad-hoc review keep their own sets. Why: the user made that choice for the build at the approval.

## Pipeline

```
lenses → quote check → dedup → verifiers → triage → fix rounds
```

The steps, the brief, the roles, the verifier counts, and the verdict results: `plugin/references/review.md` `## Invariants`, and the `strict` verifiers and panels in `plugin/references/review-strict.md` `## Invariants` (M-037); the verdicts: `plugin/agents/verifier.md` `## Invariants`. The contracts:

- Each lens gives a `Checked:` line (`prompt-rules.md`, return shape); in a unit review `specstral result add` refuses a result without it, and does not store it.
- Saved results (M-048): in `build`, `quick`, and `uat`, each reviewer and verifier saves its result with `specstral result add` and returns only the line that it prints, and the session reads the short lines of the step with `specstral result list`: [review results](review-results.md). The command checks the form and the quotes, numbers the findings, and finds the exact duplicates. In `/specstral:review`, the session does these steps, with `specstral quote`. Why: the text of these agents filled the context of the session.
- Quote check: each `file:line` of a finding or a verdict carries a short exact quote of that line. A finding whose location quote is not found is rejected with `quote not found: <file:line>`, in a unit review only at the second try of its agent, and a vote whose quote is not found does not count. A wrong quote only in another text of the finding rejects it in `/specstral:review`, and marks the citation in a unit review (M-048 D-09). Why: a made-up finding or refutation can cite a real file and line. A line that holds a secret, and a changed secret file: [secrets](secrets.md) `## Review`.
- Each finding has: `F-##` (numbered by `specstral result add`; by the session in `/specstral:review`, and for a finding that no reviewer saved: a failed check, a verifier lead), severity, confidence, a `pre-existing` tag, the lens, the location, the quote, the bug class, and a short description; a security finding also its threat model. `report.md` stores neither the rationale, the quote, nor the threat model; the `## Findings` text starts with the bug class: `<bug class>: <description>`.
- Severity: four levels, Critical, High, Medium, and Low, one threshold each. The table lives in `plugin/references/review.md` `## Invariants` (`- Severity`), equal in `plugin/agents/reviewer.md` `## Invariants` and `plugin/agents/verifier.md` `## Invariants` by the prompt lint (rule `review-tables`) (M-036 D-01). Why: the lenses, the verifiers, and triage rate a defect on one scale, and the verifier count and the fix rule follow from it.
- Confidence: `high`, `medium`, or `low`, by the evidence of the defect: the `- Confidence:` line of `plugin/references/review.md` `## Invariants`, equal in `plugin/agents/reviewer.md` `## Invariants` (rule `review-tables`).
- A finding that is reported again keeps its number (M-048 D-05): the session treats one that was fixed as open again, and one that was rejected stays rejected. Why: a defect that comes back is not hidden, and nothing is checked twice.
- Verdicts: `confirmed`, `plausible`, `refuted`; a rejection records the cited code or spec line. A reproduction test runs in a temporary git worktree; the verifier gives its text in its result (in a unit review: in its vote file), and the fix commits it.

## Fixes and rounds

The triage, the fix rule, test first, the Low findings, the rounds, the re-review security, and the proof of a fix: `plugin/references/review.md` `## Invariants`; the review of a `uat` fix: `plugin/references/review-uat.md` `## Invariants` (M-037). Why test first: a needless fix becomes a short test attempt. The contracts:

- A reproduction test of a review finding or a `uat` bug runs red before the fix, in one commit with its fix; the finding row or the UAT-log line cites the red run. A bug-fix quick is different: its AC tests are its reproduction tests, in the AC-test commit before the code (`work-units.md` `## States`). Why: one shape for each case, and no fold of a test commit into its fix afterwards (`prompt-rules.md`, history).
- A fix that changes an AC or its test follows the rule of AC changes (`define-build-uat.md` `## build`, Q-047). The spec/intent lens (also inside `combined`) compares each accepted change with the earlier AC and its earlier test, and reports one that makes the AC weaker as a High finding of the class `weakened-ac`; its fix brings the approved AC and test back, and the weaker change waits for the user. That fix comes also after fix round 2 and counts as no round (Q-047 D-16). An accepted change made after the last review gets a re-review. Why: the session judged its own change, and only a fresh context finds a wrong judgment. An old problem that a quick fixes (below) never changes an AC or a contract: one whose fix would is not fixed.
- A pre-existing finding outside the unit's scope is not fixed, except by the next line. In a milestone, a quick, and a `uat` fix review, at both rigors, its harm and its proof decide between the result `listed, B-###`, with a backlog row, and `listed`, with none (I-009 D-05, M-043.AC-06): `plugin/references/backlog-rows.md` `## Invariants`. Why: Medium includes wrong behavior on an edge path, so a row for each such finding filled the backlog with edge cases that nobody met.
- The review of a `feature` quick, at both rigors, also fixes at most 3 such findings per quick, only ones that would get a backlog row and that are the same mistake as the quick's own work, only in files that the quick already changes, each with a test that fails before its fix, and with no change of an AC, an AC test, or a contract (I-009 D-04, M-043): `plugin/references/old-problems.md` `## Invariants`. Why: the file is open and the cause is understood, so the fix costs less than a second quick, and one quick had added 5 such rows; the limits keep the quick small, and the review does not search for more of them, because the rest would become new rows (M-043 D-05). One whose test passes before any fix ends as `listed: no reproduction (<what was tried>)`, with no row, also a Critical or High one (M-043 D-11). Why: the test run is newer proof than the finding.
- Findings still open after round 2, and a fix whose proving check did not run by the end of the command, are `- F-##:` blockers in the record's `## Blockers`.
- One commit per fix round, whose message names each finding (`git.md` `## Commits`, Q-040). A review, a re-review, and a `uat` fix review also read the project docs of `.specstral/` that wait uncommitted, as the files are. The session fixes a finding on one of them, with the result `fixed in the close commit`; that commit's message names the finding (Q-040 D-08). Why: these docs go in the close commit, after the last review, and no commit can hold its own hash.
