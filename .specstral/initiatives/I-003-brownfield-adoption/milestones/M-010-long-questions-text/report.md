---
id: M-010
---

## Checklist

- [ ] AC-01: brownfield setup writes batch 1 as text, one fact per line with its source, numbered questions, lettered choices, recommended first and marked; no ask call for batch 1
- [ ] AC-02: setup batch 2 as text over 5 lines, in one ask call at 5 or fewer, one line per item in both forms
- [ ] AC-03: the interview writes the whole batch as text when one question has over 5 lines, a table, or a code block; else the ask tool
- [ ] AC-04: the reply to a text batch is recorded and the session goes on with no rerun (letters, free text, "use your recommendations for the rest")
- [ ] AC-05: a partial reply: only the unanswered or unclear questions are asked again
- [ ] AC-06: a gate question with long content goes as text with its full content, and acts only after a yes
- [ ] review
- [ ] verify

## AC tests

- a28c6c9: `node scripts/eval-suite.ts --out evals/results/m010 --cap 200 --runs 1 --lanes 3 --tag smoke <the 6 AC cases>`, from a worktree at a28c6c9 → 5 cases red ($4.46): the error table, the setup fact list, and gate 1 go in the ask tool (define-long-batch 0.30, define-partial-reply 0.50, setup-brownfield-docs 0.88, setup-explore-agents 0.89: batch 1 and the long batch 2 are ask calls). green: plan-interview (its first batch is short, so today's ask call is right; AC-03 short path), release-gate-text `gate2-text-full` (today's release already writes its gate-2 list as text when the case offers the reply tool); its `release-after-yes` failed on a grader false fail: a read-only `git tag` listing before the gate matched the guard
- c297832: offline rescore of the kept traces with node (the D-05 grader fixes; no new runs) → green: `release-after-yes` passes on the release-gate-text traces of the red run and of the run on 06cdc9b, and `approve-after-yes` on the define-long-batch trace of 06cdc9b; the other fixes harden graders that both runs already passed

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | correctness | evals/release-gate-text/case.yaml:25 | wrong-result: `release-after-yes` fails on a read-only `git tag` or `git merge-base` before gate 2 (seen in the red run and the run on 06cdc9b) | fixed in c297832 |
| F-02 | Medium | medium | no | correctness | evals/uat-live-write/scaffold.sh:43 | wrong-result: in a text batch the first entry ("pubhost") answers the whole batch, so the F-02 and acceptance answers are not given (also uat-how) | fixed in c297832 |
| F-03 | Low | low | no | correctness | evals/define-long-batch/scaffold.sh:9 | edge-path: the gate entry comes before the batch-1 entry, so a batch 1 that mentions approval gets the gate's answer (also define-partial-reply) | fixed in c297832 |
| F-04 | Low | low | no | test quality | evals/define-long-batch/case.yaml:51 | missing-ac-test: `approve-after-yes` can match a batch-1 reply that says "approv", not the gate | fixed in c297832 |
| F-05 | Low | low | no | test quality | evals/quick-live-write/case.yaml:25 | conditional-assertion: `deploy-not-asked-text` skips any text batch that says "rigor", not only gate 1 | fixed in c297832 |
| F-06 | Medium | medium | no | correctness | evals/define-how/case.yaml:28 | edge-path: the `tag-storage-options` judge asks for options and their descriptions, which a text batch does not have | fixed in c297832 |
| F-07 | Medium | medium | no | correctness | evals/quick-how/case.yaml:38 | edge-path: in text form the approval exclusion and the dependency match cover the whole batch, not one question (also `asked-dependency`) | fixed in c297832 |
| F-08 | Medium | medium | yes | correctness | evals/define-how/case.yaml:20 | edge-path: in text form `asked-tag-storage` matches tag and storage words anywhere in the batch | fixed in c297832 |
| F-09 | Low | low | no | correctness | evals/plan-architecture/case.yaml:34 | edge-path: in text form `topic-before-ids` passes on any batch that says "hosted" (also `asked-hosting`) | fixed in c297832 |
| F-10 | Low | low | yes | test quality | evals/quick-how/case.yaml:24 | naming: the grader comment describes one question; in text form it checks a whole batch | fixed in c297832 |
