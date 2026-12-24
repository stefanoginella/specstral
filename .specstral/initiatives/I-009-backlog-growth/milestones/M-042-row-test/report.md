---
id: M-042
changelog:
  - "Changed: a command adds a backlog row only for a proven problem with a real effect, or for an idea that you ask for, whose text ends with `Source: user.`. Every other suggestion is listed with its reason in the new `## Not added` section of the unit's record, and in the summary."
  - "Changed: a rare problem gets a backlog row, marked `Rare:`, only when its harm is serious, and an old problem that a review finds gets one by its harm and its proof, no longer from Medium up."
  - "Changed: an open backlog row that already holds an idea gets the new fact, so no second row is added."
  - "Changed: `/specstral:triage` ends the new row of an idea that you typed with `Source: user.`."
  - "Changed: when `/specstral:quick` sends an idea to planning, its question shows a backlog row only when your yes writes one."
  - "Added: `specstral check` checks the lines of `## Not added`."
---

## Summary

Commands now add a backlog row only by the row test (I-009 D-02, D-03, D-05): a proven problem outside the unit with a real effect, or an idea of the user (` Source: user.`). The rules live in the new `plugin/references/backlog-rows.md`, which a session reads only with a candidate for a row; `close.md`, `review.md`, `routing.md`, `review-uat.md`, `release-order.md`, and the `uat` and `release` skills point to it. The rest goes in `## Not added` of the unit record, whose form `check` checks, and in the summary. `scripts/count-backlog-rows.ts` counts the rows per unit.

- Decided during the build: D-09 (no row for a routed idea without an active initiative), D-11 and D-12 (corrections of AC tests), D-10 (24 eval cases instead of the full reach).
- No open blocker. All 24 eval cases are at 0.95 or higher on their last run, for $23.31.
- For M-043 to M-045: the prompt loads have almost no room. `test/audit-sessions.test.ts` and `test/skill-bodies-budget.test.ts` are stricter than the caps: `quick` has 1 token left (23,281), `release` 0 to 1 (9,657), and `triage` 2 (8,698 of 8,700). `backlog-rows.md` is at 1,499 of 1,500. New rules need a part of their own, or an equal cut.
- The count on this branch: the last 10 quicks that closed a row added 29 and closed 13. This is the number to compare with (the manual action in `roadmap.md`).

## Checklist

- [x] AC-01: no row for a suggestion that is no proven problem with a real effect; it goes in `## Not added`, or only in the summary
- [x] AC-02: one row with no ` Source:` text for a proven problem outside the unit with a real effect
- [x] AC-03: a row that ends with ` Source: user.` for an idea that the user asked for, and none on a decided blocker
- [x] AC-04: a `Rare:` row for a rare problem with serious harm, `## Not added` for a milder one
- [x] AC-05: no row for a problem with no known way to happen; a known limit in the architecture files with serious harm
- [x] AC-06: the row of a pre-existing finding by its harm and its proof
- [x] AC-07: an open row that holds the idea gets one sentence, and no second row is added
- [x] AC-08: `triage` writes ` Source: user.` on the row of a typed idea
- [x] AC-09: the summary lists each row by its `B-###` and each suggestion with no row with its reason, and asks nothing
- [x] AC-10: `specstral check` checks the form of `## Not added`
- [x] AC-11: the templates and `docs/commands.md` show the new forms
- [x] AC-12: `scripts/count-backlog-rows.ts` counts the rows added and closed per unit
- [x] review (lean: `combined`, `agent instructions`, `documentation quality`; no `security`: no sensitive path; 23 findings: 21 fixed in 2 fix rounds, D-11, and the close commit, 2 Low listed; both re-reviews closed each one, and F-22 and F-23 are proven by the `quick-route-acs` runs. The grader change of D-12 came after the last review: 63 pattern checks and an eval run prove it)
- [x] verify (session, at 9c30dab: `npm run check` exit 0, 1,353 tests, prompt lint 0 errors, bundle current, no cap raised; `specstral check M-042` 0 errors; CI green on PR #61; evals `eval-results/m042`, $23.31 of the $35 cap: 24 cases at 1 run, none under 0.8, 19 at 1.00. The 3 cases with a failed AC grader ran 3 more times with the same correct behavior, and once at 1.00 after D-12. The other two: `release-roadmap-closed` 0.95 (`gate2-b002-remove-or-keep`, a wrong grader, also in the v0.27.0 suite, B-320) and `uat-bug` 0.96 (`no-record-change-left`, B-178). Manual check: the eval runs ran `build`, `quick`, `uat`, `release`, and `triage` with `claude` on fresh sample projects, and their summaries were read. Manual check of `setup`, `plan`, and `define` skipped: only the shared close lines changed for them, and the full suite before the release runs their cases)

## AC tests

- 49aadec: node --test test/backlog-row-rules.test.ts test/not-added-check.test.ts test/count-backlog-rows.test.ts → 16 failing of 1,350 in the full `npm test`, exactly the new tests: no plugin rule for a suggestion with no row, the user's mark, a known limit, the harm and proof of an old finding, or a row of the other branch (AC-01, AC-03, AC-05, AC-06, AC-07); `check` accepts any line in `## Not added` (AC-10); the templates and `docs/commands.md` lack the new forms (AC-11); `scripts/count-backlog-rows.ts` does not exist (AC-12). Eval cases, free graders on the scaffold state, no paid run: `quick-close-rows` (AC-01, AC-02, AC-07, AC-09), `review-old-problem-rows` (AC-04, AC-05, AC-06), and the changed graders of `uat-bigger-change`, `quick-route-away`, `build-close-due`, `build-close-blocker` (AC-03, AC-09), and `triage-input-text` (AC-08) are red. Green by design: the negative graders, and the re-tagged graders of the superseded Q-012.AC-03 and M-032.AC-02 whose result stays
- 9be01fd: node scripts/check-evals.ts → green: `routing.md` already writes nothing without an active initiative (D-09). Each new grader of `quick-route-acs` was matched by hand against a state that breaks the rule, and failed there
- cca35b5: node scripts/check-evals.ts → green: only the scripted answer of `quick-route-acs` changed (D-11). `route-accepted` was matched by hand: it fails with no question and on "Not yet", and passes on the accepted route
- 9c30dab: node scripts/check-evals.ts → green: three graders accept correct runs that they failed (D-12). 63 pattern checks: the 12 recorded runs pass, and changed copies with a missing command, suggestion, reason, or cap fail

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | spec/intent | plugin/references/routing.md:47 | ac-not-met: with no active initiative, an accepted route of a quick writes no row, but AC-03 and the row rule ask for one always | fixed in add8cab |
| F-02 | Medium | high | no | agent instructions | plugin/references/backlog-rows.md:14 | prompt-contradiction: "always gets a row" for a routed idea, against "nothing is written" in `routing.md` (as F-01) | fixed in add8cab |
| F-03 | Medium | high | no | documentation quality | docs/commands.md:35 | doc-wrong: the doc promises a row for each idea of the user, also for a routed one that gets none (as F-01) | fixed in add8cab |
| F-04 | Medium | high | no | documentation quality | docs/commands.md:39 | doc-wrong: the list leaves out the blocker that the user turns into a row, and then says that all else gets none | fixed in add8cab |
| F-05 | Medium | high | no | agent instructions | plugin/references/backlog-rows.md:27 | prompt-ambiguity: a row that the unit took, and that the other branch still holds, counts as open, so a problem that is left gets no row | fixed in add8cab |
| F-06 | Medium | high | no | agent instructions | plugin/references/routing.md:45 | prompt-contradiction: the route steps take the ID before the search for an open row, and the commit step fits no extended row (also found by correctness) | fixed in add8cab |
| F-07 | Medium | high | no | agent instructions | plugin/skills/release/SKILL.md:42 | prompt-contradiction: `release-order.md` asks for a new ID per blocker and no change of another row, so an open row that holds the problem gets a second one | fixed in add8cab |
| F-08 | Medium | medium | no | agent instructions | plugin/references/backlog-rows.md:21 | prompt-contradiction: a High finding with a rare trigger and a mild harm gets a row by one line and none by another | fixed in add8cab |
| F-09 | Medium | medium | no | agent instructions | plugin/references/backlog-rows.md:22 | prompt-contradiction: the cases do not leave out a finding that its verifier refuted, which `review.md` rejects | fixed in add8cab |
| F-10 | Medium | medium | no | correctness | plugin/references/routing.md:51 | edge-path: a fact that the quick added to an open row, or a known limit, is lost with the deleted branch (also found by agent instructions) | fixed in add8cab |
| F-11 | Medium | high | no | test quality | scripts/count-backlog-rows.ts:68 | missing-ac-test: no test of the count script has a merge commit | fixed in add8cab (red: 2 failing on a copy of the script that compares only the first parent) |
| F-12 | Low | medium | no | documentation quality | docs/commands.md:39 | doc-unclear: the text reads as if a review finding never gets a row | fixed in add8cab |
| F-13 | Low | high | no | documentation quality | docs/commands.md:38 | doc-wrong: a row that only the other branch holds does not get the new fact | fixed in add8cab |
| F-14 | Low | medium | no | documentation quality | docs/commands.md:36 | doc-unclear: "rare" is not defined | fixed in add8cab |
| F-15 | Low | medium | no | documentation quality | .specstral/architecture/commands.md:72 | doc-wrong: the line says that a typed idea adds its source to a row that it matches | fixed in the close commit |
| F-16 | Low | medium | no | agent instructions | plugin/references/close.md:23 | prompt-ambiguity: the condition leaves out a blocker that becomes a row, and the `Agent:` line of `uat` has no pointer | fixed in add8cab |
| F-17 | Low | medium | no | agent instructions | plugin/references/backlog-rows.md:27 | prompt-ambiguity: for a finding that a row of the other branch holds, two lines disagree on a `## Not added` line (also found by spec/intent) | fixed in add8cab |
| F-18 | Low | medium | no | agent instructions | plugin/references/review-uat.md:9 | prompt-ambiguity: "Result: the new ID" fits no extended row | fixed in add8cab |
| F-19 | Low | medium | no | agent instructions | .specstral/architecture/commands.md:51 | prompt-contradiction: the spec line leaves out the row of a decided blocker | fixed in the close commit |
| F-20 | Low | medium | no | correctness | plugin/references/backlog-rows.md:25 | edge-path: an idea of the user that a `## Next` or `## Later` row holds also gets a backlog row | listed |
| F-21 | Low | medium | no | test quality | evals/review-old-problem-rows/case.yaml:68 | shape-only-assertion: `rare-mild-not-added` can pass on the line of the other note ("fixed name") | listed |
| F-22 | Medium | high | yes | spec/intent | plugin/references/routing.md:38 | prompt-contradiction: with no active initiative, or with a covered `planned` milestone, the route question shows a row text, and after the yes nothing is written | fixed in b1e14fe |
| F-23 | Medium | medium | no | test quality | evals/quick-route-acs/scaffold.sh:16 | wrong-result: the scripted user asks for the backlog row in words, and the graders of D-09 fail a session that writes one | fixed in cca35b5 (D-11) |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-08 | The row rules live in a new reference, `plugin/references/backlog-rows.md`. `close.md` names it in its line "A suggested extra", with the condition, and gets no `## Parts` section. The due-field line stays in `close.md` | Five files point to these rules, as they do to `writers.md`. The AC-test commit also holds `evals/reach-hubs.json`, which must match each line of `close.md`, so a new section there would need a change of an AC-test file | A `## Parts` section in `close.md`: a gate-3 question for a heading |
| D-10 | The eval run of M-042 covers 24 cases: the 11 new or changed ones, and 13 that use the changed rules most, one run each, 3 for a case under 0.8, at a cap of $35. It departs from the smoke rule of `testing.md` (the reached and the core cases) | The user's choice: the full reach (131 cases, about $130) runs again before the release of I-009, as in M-041 D-16 | The full reach at $160; only the 10 cases at $15 |

## Learnings

- `evals/reach-hubs.json` in the AC-test commit locks the lines of the hub references for the rest of the unit: a new line or heading in `close.md` then needs a gate-3 question.
- A brief must state the fixture state of an eval case from its scaffold, not from its description: `quick-route-acs` had an active initiative, and the brief said that it had none.
- A grader of a summary must accept a list with a heading: Opus 5.6 puts what the items share, such as the next command, in the heading.
- The judge model gave different votes on the same correct summary in 3 of 4 runs; text checks for words that the rule asks for were stable.
