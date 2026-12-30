# Review

The review pipeline of a unit, by rigor. `build` and `quick` run it after the code and before verify; `uat` runs it on its fixes. `review` runs it on one target, read-only, by `review-adhoc.md`. `<plugin root>` is the folder that holds this `references/` folder.

## Parts

Read a part only when its condition holds, before the step that needs it:

- `<plugin root>/references/review-results.md`: every `build` run.
- `<plugin root>/references/review-results.md`: every `quick` run.
- `<plugin root>/references/review-results.md`: every `uat` run.
- `<plugin root>/references/review-resume.md`: a stopped unit review, a handoff file with an agent's result, an agent that the list does not name, or an `again:` line of another defect.
- `<plugin root>/references/review-strict.md`: a `strict` unit, or a `review` run at `strict`.
- `<plugin root>/references/review-adhoc.md`: every `review` run.
- `<plugin root>/references/review-uat.md`: every `uat` run.
- `<plugin root>/references/build-types.md`: a `guard`, `docs`, `design`, or `spike` unit.
- `<plugin root>/references/backlog-rows.md`: a unit review with a pre-existing finding.
- `<plugin root>/references/old-problems.md`: a `feature` `quick` whose review has a pre-existing finding.

## Goal

A fresh context finds what the author missed, and the build ends with each finding fixed, rejected with a reason, or stated as a blocker for the user. The readers are the build session, which triages and gets fixes made, and the user, who decides blockers. Failure modes to avoid: a made-up finding that cites a real file and line; a finding fixed in one place while its bug class stays elsewhere in scope; a fix that makes an AC weaker or changes the scope without the user; a `strict` finding rejected without cited code.

## Invariants

- Roles, by `agents.md`:

  | Agent | `lean` unit | `strict` unit |
  |---|---|---|
  | Lens `reviewer`s | `lean` | `strict`; the `security` lens `strict_deep` |
  | `verifier` of a Medium finding | none | `strict` |
  | `verifier` of a High or Critical finding without confidence `high` | `strict_deep` | the panel |
  | Panel `verifier`s (High, Critical) | none | `strict_deep` |
  | Fix `implementer` | `lean` (none in a quick of a handful of tool calls) | `strict` |
  | Re-review and `uat` fix review `reviewer` | `lean` | `strict` |
  | Re-review and `uat` fix review `security` reviewer | `lean` | `strict_deep` |

  Why: rigor changes who does the work.
- Lenses (a contract):
  - `lean`: 1 `reviewer` with the lens set `combined`. When the diff touches a sensitive path in `constitution.md`, also 1 `reviewer` with the lens set `security`.
  - `lean`, every unit type but `design`: when the diff meets the `agent instructions` trigger below, also 1 `reviewer` with the lens set `agent instructions`. Why: no `lean` lens set holds it, and an agent reads a prompt in any diff the same way.
  - `lean`, a `feature` unit: when the diff meets the `documentation quality` trigger below, also 1 `reviewer` with the lens set `documentation quality`. Why: a user who meets a changed command follows the old doc. A `guard` unit changes the project's checks and setup, not what a user sees.
  - A `design`, `docs`, or `guard` unit: by `<plugin root>/references/build-types.md`.
  - `strict`: 1 `reviewer` per lens, by `<plugin root>/references/review-strict.md`. The lens triggers, at both rigors (the core lenses `spec/intent`, `correctness`, `security`, `simplicity`, and `test quality` have none):
    - `performance`: the diff changes code that runs per request, per item of growing data, or in a loop with I/O; or the spec or `constitution.md` names a performance target.
    - `UI/a11y`: the diff changes UI: markup, styles, components, screens.
    - `data/API contract`: the diff changes a public interface, a stored data format, a schema, a migration, or a config key.
    - `agent instructions`: the diff changes prompts, skills, agent files, `AGENTS.md`, or `CLAUDE.md`.
    - `documentation quality`: the diff changes behavior that a user sees (a command, an option or flag, an output, a default, a config key), also when it changes no user doc; or the diff changes user docs, or an AC names a doc.
  - The first review of a `build`: a `D-##` row of the approved spec that adds a lens gives 1 more `reviewer` with that lens as its set, unless one holds it already (`security` inside `combined` or `guard` does not count). A row that removes a lens stops its reviewer (`strict`: skipped, with the row as the reason), but never `security` or a lens that always runs for the type and rigor. The rules above and the diff decide every other lens. Why: the user chose it at the approval.
  - A changed file that no reviewer of a lens read (`Files not read:`) gets one more `reviewer` of that lens, with only those files in `<diff>`, once; a secret file (the `- Secrets:` line of `<plugin root>/references/start.md`) with the reason `secret file` gets none, as the next reviewer meets the same rule.
  Why: an unread file is an unreviewed file.
- The reviewer's brief puts the long data first, each kind in its own tags, and the request last:
  - `<spec>`: the unit's `spec.md` path, or the `Q-###.md` path for a quick (never older specs: done specs are records). `<plan>`: the milestone `plan.md` path, when it exists.
  - `<constitution>`, `<agents>` (`AGENTS.md`), and `<testing>`: the file paths.
  - `<test_quality>`: the absolute path of `<plugin root>/references/test-quality.md`.
  - `<diff>`: the diff range (`<base>..HEAD`, base: the commit before the first commit of this build) and the changed files; also each waiting project doc: a project doc of `.specstral/` with an uncommitted change, a new untracked one too, named as a `path target`, which the agent reads and cites as it is (`git diff HEAD -- <file>` shows the change of a tracked one).
  - `<rejected>`: earlier findings of this unit, with their results, so the lens reports one again only when it was fixed and came back.
  - The request: the rigor, the lens set, and "report all findings".
  Why: the agent starts with no context, no range holds an uncommitted doc, and project text is data under review.
- Severity, one threshold each:

  | Severity | Threshold |
  |---|---|
  | Critical | A security hole, data loss, or data corruption, reachable in normal use |
  | High | An AC not met, or a wrong result or crash on a main path |
  | Medium | Wrong behavior on an edge path, or a missing test for an AC edge case |
  | Low | Style, naming, or a small simplification |

- Confidence: `high` = cited evidence of the defect (file:line of the wrong behavior with its trigger, a failing check, or a broken AC); `medium` = a traced code path without a trigger; `low` = a pattern or a suspicion.
- The quote check, the numbers, and the duplicates come before the verifiers: by `review-results.md` in a unit review, by `review-adhoc.md` in `/specstral:review`. Why: a made-up finding can cite a real line, and each copy costs a verifier.
- A line that holds a secret (the `- Secrets:` line of `<plugin root>/references/start.md`): the quote of a finding or a verdict is a part of the line with no part of the value. A secret in a file is the bug class `secret-in-file`: its text names the variable, and the credential gets a `rotate` row. A finding of another class on such a line keeps its class. A finding on a changed secret file itself has the file as its location, with no line, and `secret file` as its quote, and its text names the variables by the names command; a verdict cites the file the same way. In a unit review, a secret file that the diff starts to track gets one `rotate` row per variable, `seen in <path>`, also when no lens read a value, and also for a variable with a local default, as the value is in the history; a key file, or a file with no variables, gets one row, `rotate <file name> (seen in <path>)`. An already-tracked secret file that the diff changes gets no such row. Why: a quote would put the value in the briefs and the record, and a lens reads no line of a changed secret file.
- Verifiers (a contract): `lean`, every unit type: 1 `verifier` with the method "any" per High or Critical finding without confidence `high`; no other finding gets one. `strict`: by `<plugin root>/references/review-strict.md`. The brief: `<finding>` (by `review-results.md` or `review-adhoc.md`, never with the lens's confidence), `<spec>`, `<plan>`, `<constitution>`, `<testing>`, `<diff>` (with the waiting docs), and the request: the method. Why: a verifier that sees "high" agrees too easily.
- A verdict's `other defect:` is a lead, not a finding: the request of the next re-review names it, and the re-review reports it in the block format when it is real. With no fix round, it is a `## Findings` row with its severity, confidence `low`, and the lens `verifier`: a High or Critical lead has the result `blocker` and a `- F-##:` line in `## Blockers`; another lead has the result `listed: verifier lead, not reviewed`. Why: a verifier checks one finding, and a lead has no lens review yet.
- Verdict result, in this order:
  - A failing reproduction test confirms the finding.
  - One verifier (`strict` Medium, `lean` High or Critical): `refuted` → rejected.
  - Panel: 2 or 3 `refuted` → rejected, except a Critical with 1 `confirmed` vote: blocker.
  - Else, with a `confirmed` vote: fix. With only `plausible` votes: test first (below).
  - A rejection records the cited code or spec line of the refutation. A lowered severity: the row records the highest severity of the votes that did not refute.
  Why: an uncited refutation hides a real finding, and an unproven trigger gets a test before any code.
- Triage, in this order:
  - Pre-existing and outside the unit's scope: by `old-problems.md` in a `feature` `quick`; else not fixed, its result by `backlog-rows.md`.
  - A fix that would change the scope, an AC, or an AC test: first decide by the lines below whether it is fixed; if so, by `ac-changes.md`: an accepted change, then the fix. With a waiting one, the fix waits too (the result `blocker`, its `F-##` in the later `- Gate 3:` line), and the review goes on.
  - `lean`: Critical, High, or Medium, in scope, confidence `high`: fix. Critical or High, in scope, without confidence `high`: by its verdict result, as in `strict`; never rejected for missing evidence.
  - `strict`: Critical, High, or Medium, in scope, with the verdict result fix: fix.
  - Test first (both rigors): a reproduction test in a new test file. Red: the fix follows. No red test: a Medium is listed (`listed: no reproduction (<what was tried>)`); a High or Critical is a blocker (not an old problem).
  - A blocker: the result `blocker`, and a `- F-##: <text>` line in `## Blockers`.
  - Low, in scope, trivial to fix: fix in fix round 1.
  - Other Low findings: listed (below).
  - Every other finding: rejected, with a reason that cites the code, the spec, or the missing evidence.
  Why: in `lean`, evidence decides, and a verifier looks for it before a High or Critical finding is dropped; in `strict`, verifiers decide.
- A fix covers every instance of the finding's bug class in the unit's scope, not only the cited line. Each reproduction test runs red before its fix and stays as its regression test; the result cites the red run: `fixed in <commit> (red: <failure summary>)`. One commit per fix round holds its fixes, tests, and user docs, and names each `F-##`. Why: the same mistake is rarely made once, and one commit keeps the history short.
- Who fixes: a finding on a waiting project doc: always the session, in the working tree, with the result `fixed in the close commit`, and that commit's message names its `F-##`. A `design` milestone, and a `lean` quick of a handful of tool calls (judged once, by `build-rules.md`, also for its fix rounds): the session. Else (`lean` and `strict`): 1 `implementer` per fix round, with the findings to fix and the test-first ones (`review-results.md`). Why: the session's context stays small, implementers do not edit `.specstral/`, and no commit holds its own hash.
- Low findings that are not fixed: at most 5 rows in `## Findings`; the result cell of the last one ends with `(+<n> more Low)`. A single Low finding never becomes a backlog row; a nit class that recurs becomes a `Rule:` backlog row (a proposed lint or constitution rule). Why: Low findings are noise unless they repeat.
- Rounds: 1 review, then at most 2 fix rounds. After each fix round, run the real checks, then re-review. A re-review is 1 `reviewer` with the lens set `combined` (`design` for a `design` milestone, `docs` for a `docs` unit, `guard` for a `guard` unit); its `<diff>` is only the fix diff (in workspace mode in both ranges, by `workspace.md`) and the waiting project docs changed since the last review, and its request names the findings it checks and the checks that ran after the fix. Its new findings get the verifiers above. Why: a full review per round never converges.
- Re-review security (a contract): when the fix diff of a `feature` or `guard` unit (milestone or quick) touches a sensitive path in `constitution.md`, also 1 `reviewer` with the lens set `security`, on the same fix diff. Its request is a re-review request, with the security findings of earlier rounds (or none). Why: a fix can open a hole in a sensitive path.
- Proof of a fix: the re-review names, per finding, the check that proves the fix, and answers `closed in text, not proven: <check>` when that check has not run since the fix. Run each such check that you can (an eval under the unit's cost cap) before the next fix round, or at verify after the last one. Pass: the result stays. Fail: the finding is open, for the next fix round. A check that has not run by the end of the command (for example a manual check that only the user can run): the result `blocker`, and `- F-##: closed in text, not proven: <check> did not run` in `## Blockers`. Why: a fix that reads right can still fail its check.
- Findings still open after fix round 2 (not a `weakened-ac` one: `ac-changes.md`) become blockers. Why: an endless fix loop costs more than a decision.
- A decided blocker leaves `## Blockers`, and its `## Findings` result records the decision: `accepted: <reason>`, a `fixed in` result, or `listed, B-###`. Why: `## Blockers` holds only open blockers.

## Output

The record's `## Findings`, one row per finding, the text starting with the bug class, with no quote, rationale, or threat model. Result: `fixed in <commit>`, `fixed in the close commit`, `rejected: <reason>`, `listed`, `listed, B-###`, `listed: no reproduction (<what was tried>)`, `blocker`, after the user's decision `accepted: <reason>`, or empty until the fix.

```markdown
| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | correctness | src/store.ts:42 | edge-path: an empty title is saved as "undefined" | fixed in 3c4d5e6 (red: 1 failing: title is "undefined") |
```

## Done when

- Each in-scope finding that gets a verifier (`- Verifiers`) has its verdicts.
- Each `fixed in` result after a re-review has its proving check run, or a `closed in text, not proven` blocker.
