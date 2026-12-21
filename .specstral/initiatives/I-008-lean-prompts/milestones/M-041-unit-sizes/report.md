---
id: M-041
changelog:
  - "Changed: a quick can now hold up to 6 acceptance criteria (was 3); `specstral check` and the approval refuse a seventh."
  - "Changed: a quick of 4 to 6 ACs, or a new interface you insist on, always gets an interview before its approval, and builds in a new session with `/specstral:quick Q-###`."
  - "Changed: a milestone warns at about 12 ACs or 15 tasks (was 8 ACs or 10 tasks), and an initiative at about 12 milestones (was 8)."
  - "Changed: a `lean` milestone of more than 8 ACs is built by one implementer per group of at most 8 ACs, one after another."
---

## Summary

The unit size caps now follow the records (R-011): a quick holds at most 6 ACs (the CLI rule `quick-acs`), with an interview of at most 6 batches; a quick of 4 to 6 ACs or an insisted new interface always gets an interview, and a quick of 4 to 6 ACs ends its session after the approval and builds with `/specstral:quick Q-###` in a new session. A milestone warns at about 12 ACs or 15 tasks (a `design` milestone too), the first `feature` milestone keeps the thin-slice rule with no number, and an initiative warns at about 12 milestones. A `lean` milestone of more than 8 ACs gets one implementer per group of at most 8 AC items, in the checklist's AC order. The spec area files changed first (1be7f48). Gate 3 (D-15): the two plugin-wide M-039 checks now read a golden snapshot of the M-039 close, as they locked every later rule change. Review: 3 lenses, 9 findings after dedup, all fixed in 1 round. Verify: `npm run check` 1,183 tests, CI green; evals: only the 8 cases that M-041 wrote or changed (D-16), each 1.00, $10.87; the release full suite runs the rest (B-288). No open blocker.

## Checklist

- [x] AC-01: `check` and `set --approve` accept a quick with 6 ACs and refuse one with 7, naming the cap of 6
- [x] AC-02: `quick` routes an idea of 7 ACs away by the AC rule, with no unit and no branch
- [x] AC-03: `quick` asks the edge cases, error cases, or limits before gate 1 for a draft of 4 to 6 ACs
- [x] AC-04: `quick` asks the shape of an insisted new interface, with options and trade-offs, before gate 1
- [x] AC-05: the plugin files state a quick cap of 6 ACs and an interview of at most 6 batches, not 3 or 4
- [x] AC-06: the plugin files state the milestone warning at about 12 ACs or 15 tasks, the thin-slice rule with no number, and the initiative warning at about 12 milestones
- [x] AC-07: a quick of 4 to 6 ACs ends its session after gate 1, with `/specstral:quick Q-###` next; 1 to 3 ACs build in the same session
- [x] AC-08: `build` of a `lean` milestone of more than 8 ACs spawns one `implementer` per group of at most 8 AC items
- [x] review (lean: `combined`, `agent instructions`, and `documentation quality`; no `security`: no sensitive path; 9 findings after dedup, all fixed in 1 fix round; re-review: each closed, F-04 to F-09 by reading the fixed text, F-01 to F-03 by their eval cases at verify; no new Medium+ finding)
- [x] verify (session, at 45e059b: `npm run check` pass, 1,183 tests, prompt lint 0 errors and 0 warnings, bundle current, budgets under their caps (`quick` ~23,109 of 23,200); `specstral check M-041` 0 errors; AC-test commit 16f6767 red as recorded, d6fadd7 green by D-15; CI green on PR #53 at 9bff027; evals in `## Eval runs`, all 8 at 1.00; manual check: the eval runs of `quick` (5 cases) and `build` (2 cases) ran each changed path with `claude` on a fresh sample project; `define` and `plan` manual check skipped: their change is the number of a size warning, which no sample milestone or plan reaches (over 12 ACs or 12 milestones), and `test/unit-sizes.test.ts` checks the text)

## AC tests

- 16f6767: npm test, node scripts/check-evals.ts, and each new `scaffold.sh` once in a `mktemp -d` folder → 14 failing of 1,183, exactly the new tests: AC-01 `check` and `set` refuse 6 ACs and name the cap of 3 (4 tests); AC-05 no plugin file states the cap of 6 or 6 batches, and `routing.md` and the `quick` skill state 3 ACs and 4 batches; AC-06 no plugin file states about 12 ACs, about 15 tasks, or about 12 milestones, and `define`, `plan`, and `roadmap-match-plan.md` state about 8 and about 5. Eval cases, free graders on the scaffold state: AC-02 `quick-route-acs` no route question that names a cap of 6; AC-03 `quick-interview-acs` no quick unit and no batch before gate 1; AC-04 `quick-insist-interface` llm grader `asked-interface-shape` only, red by design; AC-07 `quick-new-session` no approval, define commit, or next command; AC-08 `build-lean-groups` no two implementers before the review. Green by design: the 1-to-3-AC half of AC-07 (`quick-small-fix`) and the 8-or-fewer half of AC-08 (`build-lean`), and the no-unit, no-branch, and no-write graders. `check-evals.ts` passes; no paid run
- d6fadd7: node --test test/audit-sessions.test.ts → green: D-15 points the M-039.AC-02 rule check and the M-039.AC-04 keep check at a golden snapshot of the M-039 close (63a1dc4), where they passed; 20 of 20 pass, npm test 1,183 pass

## Eval runs

- `evals/results/m041` (D-16, 1 run each, at 9bff027): `quick-route-acs` 1.00 (AC-02), `quick-interview-acs` 1.00 (AC-03; F-01, F-02), `quick-insist-interface` 1.00 (AC-04; F-01), `quick-new-session` 1.00 (AC-07; F-02), `quick-small-fix` 1.00 (AC-07, 1 to 3 ACs), `build-lean-groups` 1.00 (AC-08; F-03), `build-lean` 1.00 (AC-08, 8 or fewer), `quick-route-away` 1.00; $10.87 of the $50 cap. None below 0.8 or its baseline, so no 3-run reruns. The other reached cases run in the release full suite (D-16, B-288).

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | medium | no | spec/intent | plugin/skills/quick/SKILL.md:49 | ac-not-met: step 6 opens "Optional interview" and ends "When nothing is open, go on at once" with no scope, so a fully stated 5-AC idea can skip the interview that AC-03 and D-09 require (also the agent instructions lens) | fixed in cd10088 (eval proof: `quick-interview-acs`, `quick-insist-interface`) |
| F-02 | Medium | medium | yes | spec/intent | plugin/references/routing.md:15 | ac-not-met: the hard rule "Fits one session" can route away a quick of 4 to 6 ACs, which the quick skill now runs in two sessions (also the agent instructions lens, Low) | fixed in b3a3a98 (eval proof: `quick-interview-acs`, `quick-new-session`) |
| F-03 | Medium | medium | no | test quality | evals/build-lean-groups/case.yaml:45 | wrong-red-reason: `first-group-at-most-eight` fails when the first brief names AC-09 or AC-10 only to exclude them | fixed in c811aa2: the prompt says a group's brief names no AC of another group; grader unchanged (eval proof: `build-lean-groups`) |
| F-04 | Low | medium | no | agent instructions | plugin/references/build-rules.md:27 | prompt-ambiguity: the group rule does not say when a group's items close, and "build order" has no meaning for a `lean` milestone | fixed in c811aa2 |
| F-05 | Low | high | no | agent instructions | plugin/skills/quick/SKILL.md:3 | prompt-contradiction: the description still says "end to end in one session" (also the combined lens) | fixed in cd10088 |
| F-06 | Low | medium | no | agent instructions | plugin/skills/quick/SKILL.md:31 | context-bloat: the first session of a 4-to-6-AC quick reads `build-rules.md` "after gate 1" and builds nothing | fixed in cd10088 |
| F-07 | Low | low | no | agent instructions | plugin/skills/quick/SKILL.md:113 | prompt-ambiguity: the general "A quick:" Done-when line also matches the first session of a 4-to-6-AC quick | fixed in cd10088 |
| F-08 | Low | medium | no | documentation quality | README.md:98 | doc-unclear: "it builds in a new session" does not say that the user runs `/specstral:quick Q-###` | fixed in 4626d35 |
| F-09 | Low | medium | no | documentation quality | README.md:98 | doc-missing: no user doc names the required interview of an insisted new interface (AC-04) | fixed in 4626d35 |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-16 | The M-041 eval run covers only the cases that the milestone wrote or changed (`quick-route-acs`, `quick-interview-acs`, `quick-new-session`, `build-lean-groups`, `quick-insist-interface`, `quick-small-fix`, `build-lean`, `quick-route-away`), 1 run each and 3 for a case below its baseline, at a cap of $50; this departs from the `testing.md` smoke rule (the reached and core cases) | The user's choice: M-041 is the last milestone of I-008, and the release full suite runs every case that the changes since v0.23.0 reach right after it, so a full reach run now (136 cases, about $170) would run again at release (B-288) | The full reach at $220 or $180 |

## Learnings

- An audit test that compares the working tree with its baseline locks every later change of the audited files: M-041 was the first unit after M-039 to change a skill rule, and both plugin-wide M-039 checks failed (D-15, B-289).
- The eight changed cases cost $10.87 for one run, against about $170 for the full reach of 136 cases; the release full suite runs the same reach again (D-16, B-288).
