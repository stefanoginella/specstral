---
id: Q-009
title: eval heavy tier
type: feature
rigor: lean
status: released
spec_hash: 5592447b2068b5913179a0e55a23e582b6360834affe4a2a786dd362a5c469b5
ac_test_commits:
  - 2e5ee9e96635377c85ec008259645bd2f3595109 5592447b2068
changelog:
  - "Changed: a unit's smoke eval run skips the 17 most expensive eval cases when a lighter case covers the same change; the full suite before a release still runs them."
---

## Spec

The eval runs of `evals/results` cost $2,637 (list price) in three weeks, and one smoke pass of all 143 cases costs about $190 by the means of `evals/reach-map.json`. Of the 18 cases with a recorded mean of $2.40 or more per run, 17 cost $78 of it (41%), and the 7 strict build and review cases among them scored below 1.00 in 4 of 135 runs. These 17 cases get the tag `heavy`: `build-departure`, `build-strict`, `quick-gate3-strict`, `quick-strict`, `review-adhoc-run`, `review-adhoc-run-yes`, `review-adhoc-strict`, `review-adhoc-workspace-strict`, `review-baseline`, `review-baseline-checklist`, `review-baseline-import`, `review-baseline-rerun`, `review-baseline-workspace`, `review-docs-strict`, `review-guard-strict`, `review-panel`, and `review-secret`. The 18th, `review-clean`, keeps running: no hub-map entry names it, its name holds no topic, and it is the only case that guards against a false High finding on a clean diff. In the smoke suite (`--reach <base> --tag smoke`), a rule that also reaches a case without the tag no longer reaches a heavy case, unless the rule is narrow: the case's own files, its fixture, a hub-map entry that names it, a changed line with a topic that its name holds, or no recorded run. The driver names the skipped heavy cases and their recorded cost. With any other tag, the full suite before a release included, the reach is as before. `testing.md` `## Rules` and `architecture/eval-reach.md` state the tier. Why: a unit's smoke pass pays most for the cases that fail least, and the release still runs them.

### Acceptance criteria

- AC-01: `node scripts/eval-suite.ts --out <dir> --cap <usd> --reach <base> --tag smoke --dry-run` leaves a `heavy` case out of its case list and names it in a `skipped heavy` line with the recorded cost of the skipped cases, when each rule that reaches the case also reaches a case without the tag and is none of: its own files, its fixture, a hub-map entry that names it, a changed line with a topic that its name holds, no recorded run.
- AC-02: The same command lists a `heavy` case with its rules, when a narrow rule of AC-01 reaches it, when a rule reaches no case without the tag, or when the tag is not `smoke`.
- AC-03: `npm run check` fails and names the case file, when a case has both the `core` and the `heavy` tag.

## Route

quick

## Checklist

- [x] AC-01: a smoke reach skips a heavy case that only broad rules reach, and names it with its cost
- [x] AC-02: a narrow rule, a rule with no lighter case, or another tag still reaches a heavy case
- [x] AC-03: the eval-case check refuses a case with both the core and the heavy tag
- [x] review (1 `combined` reviewer: F-03 fixed, F-01 and F-02 rejected by the quote check with their substance covered by D-01; re-review of the fix diff: no findings)
- [x] verify (HEAD 6807d76): `npm run check` passes (772 tests, bundle current, budget ~997 tok, prompt lint 0 errors, 143 cases with the canary graders); `specstral check Q-009` 0 errors; the branch reaches no eval case (`--reach main --dry-run`, smoke and full: 0 cases), so no eval run and no eval cost; no `src/` change, so no bundle rebuild; no command changed, so no manual check; after the user's yes, the branch is pushed with draft PR #8, and its CI is green (both `check` runs pass)

## AC tests

- 2e5ee9e: `node --test test/eval-heavy.test.ts` → 7 failing: 6 with `suite.reachRun is not a function`, and the eval-case check exits 0 for a case with the core and the heavy tag

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | test quality | test/eval-heavy.test.ts:403 | shape-only-assertion: the AC-02 test accepts a case line that holds the name and the cost without its rules | rejected: quote not found: test/eval-heavy.test.ts:403 |
| F-02 | Low | medium | no | correctness | scripts/eval-suite.ts:271 | edge-path: the skipped heavy line counts a skipped case with no recorded cost as $0 and does not say so | rejected: quote not found: scripts/eval-suite.ts:271 |
| F-03 | Low | medium | no | correctness | scripts/check-evals.ts:120 | unhandled-error: a core and heavy case ends the eval-case check before the hub-map problems and the canary summary | fixed in 85b86ce |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The substance of F-01 and F-02 is covered in 6807d76, although the quote check rejected both: a unit test of the rules that a reach run prints (`test/eval-reach-run.test.ts`), and the count of skipped cases with no recorded cost in the `skipped heavy` line | Both quotes exist, at `test/eval-heavy.test.ts:98` and `scripts/eval-suite.ts:187`: the reviewer cited lines of the diff output, not a made-up defect. The AC test is unchanged | Drop both findings; change the AC test (a gate 3) |

## Learnings

- The 1-hour cache writes of the session, not the re-read context, are the largest part of an eval run's cost (41% at list price); the reference text that a session loads is about 20% of those writes (B-113).
- A tags-only change of a case file reaches no case, so a tier set by tags costs no eval run.
