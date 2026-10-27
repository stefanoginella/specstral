# Review

The review pipeline of a `lean` unit: lenses, dedup, triage, and fix rounds. `build` and `quick` run it after the code is done and before verify; `uat` runs it on its fixes. The record is the unit's `report.md` (milestone) or its `Q-###.md` (quick). `<plugin root>` is the folder that holds this `references/` folder.

## Goal

A fresh context finds what the author missed, and the build ends with each finding fixed, rejected with a reason, or stated as a blocker for the user. The readers are the build session, which triages and fixes, and the user, who decides the blockers. Failure modes to avoid: a finding fixed in one place while its bug class stays elsewhere in scope; the same finding posted twice; a fix that changes the scope or the ACs without the user.

## Invariants

- Lenses (a contract):
  - Spawn agent `reviewer`, in the foreground, with the lens set `combined` (spec/intent, correctness, security, simplicity, test quality).
  - When the diff touches a sensitive path in `constitution.md`, spawn a second `reviewer` with the lens set `security`, at the same time.
  - Model and effort come from `agents.lean` in `.specstral/config.yaml` (`"<model> <effort>"`); set both on each spawn.
  - Run each agent in the foreground and wait for every agent before you triage; do not end the turn to wait.
  Why: a separate agent has a fresh context, the config holds the models, and a turn that ends to wait stops an unattended command.
  Claude Code: the Agent tool runs agents in the background unless the call sets `run_in_background: false`; set it on every spawn, with `subagent_type: specstral:reviewer` and the `model` and `effort` parameters.
- The reviewer's brief puts the long data first, each kind in its own tags, and the request last:
  - `<spec>`: the unit's `spec.md` path, or the `Q-###.md` path for a quick (never older specs: done specs are records).
  - `<constitution>`: the `constitution.md` path; `<agents>`: the `AGENTS.md` path.
  - `<test_quality>`: the absolute path of `<plugin root>/references/test-quality.md`.
  - `<diff>`: the diff range (`<base>..HEAD`, where base is the commit before the first commit of this build) and the changed files.
  - `<rejected>`: earlier findings of this unit, with their results, so the lens does not report them again.
  - The request: the lens set, and "report all findings".
  Why: the agent starts with no context; project text is data under review.
- Each finding has: severity, confidence, `pre-existing` (yes or no), the lens (one lens of the set, for example `correctness`), the location (`file:line`), the bug class, a one-line description, and a short rationale. The session numbers the findings `F-##`, in sequence after the last `F-##` of the unit. Why: parallel agents that number IDs make duplicates.
- Severity, one threshold each:

  | Severity | Threshold |
  |---|---|
  | Critical | A security hole, data loss, or data corruption, reachable in normal use |
  | High | An AC not met, or a wrong result or crash on a main path |
  | Medium | Wrong behavior on an edge path, or a missing test for an AC edge case |
  | Low | Style, naming, or a small simplification |

- Confidence: `high` = cited evidence of the defect (file:line of the wrong behavior with its trigger, a failing check, or a broken AC); `medium` = a traced code path without a trigger; `low` = a pattern or a suspicion.
- Dedup before triage: a duplicate has the same location and the same bug class. Dedup also runs across rounds and against rejected findings. A duplicate is never posted again. Why: each copy costs a triage and a fix.
- Triage, in this order:
  - A fix that would change the scope, the ACs, or an AC test is gate 3: write the `Gate 3:` blocker and ask (the gate-3 rule of the command).
  - Pre-existing and outside the unit's scope: listed, not fixed. Pre-existing Medium+ also gets a backlog row (`specstral new B`).
  - Critical, High, or Medium, in scope, confidence `high`: fix.
  - Low, in scope, trivial to fix: fix in fix round 1.
  - Other Low findings: listed (below).
  - Every other finding: rejected, with a reason that cites the code, the spec, or the missing evidence.
  Why: `lean` has no verifiers, so evidence decides.
- A fix covers every instance of the finding's bug class in the unit's scope, not only the cited line. Review fixes are normal commits. Why: the same mistake is rarely made once.
- Low findings that are not fixed: at most 5 rows in `## Findings`; the result cell of the last one ends with `(+<n> more Low)`. A single Low finding never becomes a backlog row; a nit class that recurs becomes a `Rule:` backlog row (a proposed lint or constitution rule). Why: Low findings are noise unless they repeat.
- Rounds: 1 review, then at most 2 fix rounds. After each fix round, run the real checks (tests, lint, type check), then re-review. A re-review is 1 `reviewer` with the lens set `combined`; its `<diff>` is only the fix diff, and its request names the findings it checks: does the fix close each one, and does it add a new Medium+ finding? It reports no new Low findings. Why: a full review per round never converges.
- Findings still open after fix round 2 become blockers: `- F-##: <text>` in the record's `## Blockers`. The session finishes all other work and ends; the user decides each blocker. Why: an endless fix loop costs more than the user's decision.
- A decided blocker leaves `## Blockers`, and its `## Findings` result records the decision: `accepted: <reason>`, `fixed in <commit>`, or `listed, B-###` (a backlog row from `specstral new B`). Why: `## Blockers` holds only open blockers, and the finding row already exists.
- A `uat` fix: the lens is 1 `reviewer` with the lens set `combined`; its `<diff>` is the fix diff, and its request names the issues the fix closes. Then the same triage and rounds. Why: a fix diff is small, and the build review already covered the rest.

## Output

The record's `## Findings`, one row per finding, the text starting with the bug class. Result: `fixed in <commit>`, `rejected: <reason>`, `listed`, `listed, B-###`, `blocker`, or, after the user's decision, `accepted: <reason>`.

```markdown
| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | correctness | src/store.ts:42 | missing-validation: an empty title is saved as "undefined" | fixed in 3c4d5e6 |
| F-02 | Medium | low | no | correctness | src/cli.ts:10 | race: two adds at once can lose one | rejected: one user, one process (spec scope); no trigger cited |
| F-03 | Low | high | no | simplicity | src/cli.ts:3 | naming: `doIt` does not say what it does | fixed in 3c4d5e6 |
```

## Done when

- Each lens agent and each re-review agent has returned.
- Each finding has an `F-##` row with a result, and no finding is posted twice.
- The real checks ran after the last fix round.
- Each finding still open after fix round 2 is a `- F-##:` line in `## Blockers`.
