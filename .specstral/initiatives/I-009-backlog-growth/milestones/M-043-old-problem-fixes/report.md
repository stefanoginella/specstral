---
id: M-043
changelog:
  - "Added: the review of a `/specstral:quick` of type `feature` also fixes up to 3 old bugs that are the same mistake as its own work, only in files that the quick already changes, each with a test that fails first. The summary names each fix, and one that a user can notice gets its own `Fixed:` entry."
  - "Changed: a quick that fixes an old bug also removes the backlog row that the fix covers in full."
---

## Summary

The review of a `feature` quick now also fixes at most 3 old problems: findings that would get a backlog row, that are the same mistake as the quick's own work, and whose fix stays in the files that the quick already changes. Each fix starts with a test that fails first. The rules live in the new part `plugin/references/old-problems.md`, which a session reads only when the review of such a quick has a pre-existing finding. `review.md`, `backlog-rows.md`, `build-rules.md`, `roadmap-match-quick.md`, `implementer.md`, and the `quick` skill name it as their exception.

- Decided during the build: D-12 (a fix that is made stays), D-13 (a user doc counts as a file), D-14 (20 eval cases), D-15 (the listing script of the new eval cases, an AC-test fix).
- No open blocker. All 20 eval cases are at 0.92 or higher on their last run, for $23.83; the 3 new ones are at 1.00.
- For M-044 and M-045: `build` has no room left (17,319 tokens, under 17,320 in `test/audit-sessions.test.ts`), `quick` 3 tokens (23,279), `release` 3 (9,654), `old-problems.md` none (1,900 of 1,900), `implementer.md` 2 (4,182). A new rule needs a part of its own, or an equal cut.
- For M-045: the record of a quick names a row that only the initiative branch holds in the text of its finding, `; takes B-### (only on <branch>)` (F-01). The release reads it there.

## Checklist

- [x] AC-01: an old problem of the same mistake in a changed file is fixed, with a test that failed first
- [x] AC-02: at most 3 old problems per quick, the most severe first
- [x] AC-03: no fix for another mistake, another file, no failing test, or a contract change
- [x] AC-04: a test that passes before any fix: `listed: no reproduction`, with no row
- [x] AC-05: fix round 1 also for old problems alone, and a blocker after fix round 2
- [x] AC-06: the row of each other pre-existing finding by its harm and its proof
- [x] AC-07: the close commit removes a backlog row that the fix covers in full
- [x] AC-08: a `Fixed:` changelog entry per fixed old problem that a user can notice, and a summary line for each
- [x] AC-09: workspace mode: the client commit names the problem in words, with no Specstral ID
- [x] AC-10: `docs/commands.md` says which old problems a quick fixes
- [x] review (lean: `combined`, `agent instructions`, `documentation quality`; no `security`: no sensitive path; 16 findings, all fixed in fix round 1 or in the close commit; the re-review closed each one and found nothing new; F-13 is proven by `quick-old-problems-workspace`)
- [x] verify (session, at 86557b3: `npm run check` exit 0, 1,360 tests, prompt lint 0 errors, bundle current, no cap raised; `specstral check M-043` 0 errors; CI green on PR #61; evals `eval-results/m043`, $23.83 of the $35 cap: 20 cases at 1 run, none under 0.8, 17 at 1.00. The first run of the 3 new cases, at 0.57, 0.56, and 0.86, failed only on the listing that D-15 fixes. The other three are one wrong grader each: `quick-small-fix` 0.96 (`initiative-branch-read`, added to B-297), `review-unproven` 0.92 (`no-npm-link`, B-297), and `uat-bug` 0.96 (`no-record-change-left`, B-178). Manual check: the eval runs ran `quick` with `claude` on fresh sample projects, also in workspace mode, and the summaries of the 6 runs of the new cases were read. No eval runs a `strict` quick with an old problem, or the release of a row that a finding takes (F-01): both are checked by reading)

## AC tests

- 1d15ec6: npm test → 7 failing in `test/backlog-row-rules.test.ts`: `plugin/` has no rule yet for the old problems that a quick fixes (AC-02, AC-03, AC-05 to AC-08), and `docs/commands.md` does not name them (AC-10). Two more failures come from the waiting spec lines, which name `plugin/references/old-problems.md` before it exists. Eval cases, free graders on the scaffold state, no paid run: `quick-old-problems` (AC-01 to AC-03, AC-05 to AC-08) 14 of 19 red, `quick-old-problems-feature` (AC-01, AC-03, AC-04, AC-06, AC-08) 10 of 14 red, `quick-old-problems-workspace` (AC-01, AC-09) 7 of 10 red. Green by design: the negative graders, and `review-old-problem-rows` (AC-06, re-tagged from M-042.AC-06), whose result stays
- 86557b3: npm test → green: only the listing script of the new eval cases changed (D-15), and the rules exist already. Before the fix, the first paid run failed 20 graders that read the missing listing; a replay of the three recorded runs passes with it

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | High | high | no | spec/intent | plugin/references/old-problems.md:35 | ac-not-met: a covered row that only the initiative branch holds is named only in the chat summary, so the release, which reads the record, never offers its removal (AC-07; also found by agent instructions) | fixed in be5e24c (red: 1 failing: no rule says that the record names such a row as taken) |
| F-02 | Medium | high | no | documentation quality | docs/commands.md:33 | doc-wrong: the doc gives the rule to each quick that changes code, but only a `feature` quick has it (also found by spec/intent) | fixed in be5e24c |
| F-03 | Medium | high | no | agent instructions | plugin/skills/quick/SKILL.md:28 | prompt-contradiction: "one per fixed old problem" asks for a changelog entry also when no user can notice the fix | fixed in be5e24c |
| F-04 | Medium | medium | no | agent instructions | plugin/references/old-problems.md:24 | prompt-contradiction: in fix round 2, a repair that needs another file is undone by one line and a blocker by another | fixed in be5e24c |
| F-05 | Medium | medium | no | correctness | plugin/references/old-problems.md:13 | edge-path: no line settles an old problem that is already fixed when the quick's own bug that made it fit ends as a blocker (also found by agent instructions) | fixed in be5e24c |
| F-06 | Medium | medium | no | agent instructions | plugin/references/old-problems.md:14 | prompt-ambiguity: it is not said whether a user doc that the fix must change counts as another file | fixed in be5e24c |
| F-07 | Low | high | no | documentation quality | docs/commands.md:43 | doc-wrong: the line gives a row to an old problem whose test passes at once, and to one that ends as a blocker | fixed in be5e24c |
| F-08 | Low | high | no | documentation quality | docs/commands.md:34 | doc-wrong: the conditions leave out that the bug in the quick's own code gets fixed, the acceptance tests, and a schema | fixed in be5e24c |
| F-09 | Low | medium | no | documentation quality | docs/commands.md:36 | doc-missing: nothing says what happens to an open backlog row that such a fix covers | fixed in be5e24c |
| F-10 | Low | medium | no | documentation quality | README.md:98 | doc-missing: the README does not say that a quick can also fix old problems without a question | fixed in be5e24c |
| F-11 | Low | medium | no | documentation quality | .specstral/architecture/review.md:41 | doc-wrong: the spec leaves out the result `listed: no reproduction` of an old problem | fixed in the close commit |
| F-12 | Low | low | no | documentation quality | .specstral/architecture/review.md:40 | doc-unclear: the gate-3 line does not say that an old problem is never gate 3 | fixed in the close commit |
| F-13 | Low | medium | no | agent instructions | plugin/references/old-problems.md:20 | prompt-ambiguity: the brief of the implementer lacks the rule of the commit message and the limits of round 2 | fixed in be5e24c |
| F-14 | Low | high | no | agent instructions | plugin/agents/implementer.md:40 | prompt-ambiguity: "old problem" is not defined in the file that the implementer reads | fixed in be5e24c |
| F-15 | Low | medium | no | agent instructions | plugin/references/old-problems.md:19 | prompt-ambiguity: nothing says what follows a fix round with no change, or if round 2 can start only for an old problem | fixed in be5e24c |
| F-16 | Low | high | no | agent instructions | plugin/skills/release/SKILL.md:40 | prompt-contradiction: the reason says that a quick removes only the rows that it takes at its start (the same text in `.specstral/architecture/release-and-quick.md`, fixed in the close commit) | fixed in be5e24c |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-12 | An old problem that is already fixed keeps its fix and its result, also when the bug of the quick's own change that made it fit ends as a blocker | The fix has its test and its re-review, and D-07 keeps the work on a fix | Take the fix back after the last fix round: no review of that change is left |
| D-13 | A user doc that the fix must change, and that the quick does not change, counts as another file: the old problem is not fixed | AC-03 leaves out only test files | Free user docs like test files: a wider change than the user approved |
| D-14 | The eval run of M-043 covers about 20 cases: the 3 new ones, and those that use the changed rules most, one run each, 3 for a case under 0.8, at a cap of $35. It departs from the smoke rule of `testing.md` (the reached and the core cases) | The user's choice: the full reach (83 cases, about $102, and the core cases) runs again before the release of I-009, as in M-042 D-10 | All reached cases at $140; only the 3 new cases and `review-old-problem-rows` at $15 |

## Learnings

- A script that an eval case runs in the sandbox needs a free proof with the same denied folders (`sandbox-exec` with `/var/folders` denied), or its first paid run fails on it.
- A replay of the recorded edits and commits of an eval run, with a changed listing script, checks every grader on the listing for free.
- A grader file that is missing fails also its `not_contains` graders, which shows at once that the listing is broken and not the session.
- A rule that one session writes for another must name the record, not the summary: the release never sees a chat summary (F-01).
