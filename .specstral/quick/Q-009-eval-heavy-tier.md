---
id: Q-009
title: eval heavy tier
type: feature
rigor: lean
status: defined
spec_hash: 5592447b2068b5913179a0e55a23e582b6360834affe4a2a786dd362a5c469b5
---

## Spec

The eval runs of `evals/results` cost $2,637 (list price) in three weeks, and one smoke pass of all 143 cases costs about $190 by the means of `evals/reach-map.json`. Of the 18 cases with a recorded mean of $2.40 or more per run, 17 cost $78 of it (41%), and the 7 strict build and review cases among them scored below 1.00 in 4 of 135 runs. These 17 cases get the tag `heavy`: `build-departure`, `build-strict`, `quick-gate3-strict`, `quick-strict`, `review-adhoc-run`, `review-adhoc-run-yes`, `review-adhoc-strict`, `review-adhoc-workspace-strict`, `review-baseline`, `review-baseline-checklist`, `review-baseline-import`, `review-baseline-rerun`, `review-baseline-workspace`, `review-docs-strict`, `review-guard-strict`, `review-panel`, and `review-secret`. The 18th, `review-clean`, keeps running: no hub-map entry names it, its name holds no topic, and it is the only case that guards against a false High finding on a clean diff. In the smoke suite (`--reach <base> --tag smoke`), a rule that also reaches a case without the tag no longer reaches a heavy case, unless the rule is narrow: the case's own files, its fixture, a hub-map entry that names it, a changed line with a topic that its name holds, or no recorded run. The driver names the skipped heavy cases and their recorded cost. With any other tag, the full suite before a release included, the reach is as before. `testing.md` `## Rules` and `architecture/eval-reach.md` state the tier. Why: a unit's smoke pass pays most for the cases that fail least, and the release still runs them.

### Acceptance criteria

- AC-01: `node scripts/eval-suite.ts --out <dir> --cap <usd> --reach <base> --tag smoke --dry-run` leaves a `heavy` case out of its case list and names it in a `skipped heavy` line with the recorded cost of the skipped cases, when each rule that reaches the case also reaches a case without the tag and is none of: its own files, its fixture, a hub-map entry that names it, a changed line with a topic that its name holds, no recorded run.
- AC-02: The same command lists a `heavy` case with its rules, when a narrow rule of AC-01 reaches it, when a rule reaches no case without the tag, or when the tag is not `smoke`.
- AC-03: `npm run check` fails and names the case file, when a case has both the `core` and the `heavy` tag.

## Route

quick
