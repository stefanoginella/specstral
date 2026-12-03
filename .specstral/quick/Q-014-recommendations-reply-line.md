---
id: Q-014
title: recommendations reply line
type: feature
rigor: lean
status: released
spec_hash: d96b91b7077951129655f62e0d2c7013ddfcfdee14475b6386d7ac94d0b1f488
ac_test_commits:
  - 4230ddec91da818881ab617201b7b4edced46258 e635defce930
  - 85a99a050b47d201e4ccd9ad7fe9f3bf8edccbd7 e3913325caa3
  - fe46f88772b870f835ca08aa561cc98466e4175d d96b91b70779
changelog:
  - "Changed: interview questions now say what \"use your recommendations for the rest\" covers: the recommended choice for each question you leave unanswered, in that batch and in the later ones. Gates and `setup` no longer offer it."
---

## Spec

The reply line of a batch offers "use your recommendations for the rest", but it never says what "the rest" covers: the questions of this batch only, or the later batches too. Users read it both ways, and sessions shorten it to "use your recommendations". The line also comes with gate and `setup` batches, where no interview exists for it to end. The interview batches say what the phrase does, in one wording, and the other batches do not offer it.

### Acceptance criteria

- AC-01: The last line of an interview batch written as text offers "use your recommendations for the rest" and says that it takes the recommended choice of each question still unanswered, in that batch and in the later batches, and ends the interview, when a `plan`, `define`, or `quick` batch goes as text.
- AC-02: The first interview batch asked through the ask tool says the same in its question text, when the interview starts with an ask-tool batch.
- AC-03: The last line of a gate question or a `setup` batch written as text does not offer "use your recommendations for the rest", when that question or batch goes as text.

### Amendments

- D-02: The AC-01 and AC-02 tests also check the "this batch" scope of the sentence, and the AC-01 test checks that the sentence is in the last line of the text batch (F-06).
- D-03: The AC-03 tests look for the phrase only in the last line of the gate or `setup` text, so a gate that quotes the user's reply passes (F-10).

## Route

quick

## Checklist

- [x] AC-01: a text interview batch says what the phrase covers
- [x] AC-02: the first ask-tool batch says the same
- [x] AC-03: gate and setup text batches do not offer the phrase
- [x] review: lean, the combined and agent-instructions lenses; 11 findings, 9 fixed in 2 fix rounds, F-06 and F-10 fixed by gate 3 (D-02, D-03), F-07 listed; both re-reviews closed every fixed finding
- [x] verify: `npm run check` passes (809 tests; prompt lint 0 errors, 2 size warnings that predate the quick); `specstral check Q-014` 0 errors; smoke (q014-smoke, `--reach main`): the 34 reached cases, all at or above 0.8 after one rerun, 30 at 1.00 on the first run; release-yes 0.20, then 1.00 on its rerun (release-yes-2): gate 2 went as text with no reply tool, B-067; define-interview 0.91, variance: a batch-2 option marked "(Recommended, in this milestone)" fails recommended-first, and batch 1 ends its first question with the sentence (F-03 proven); review-lean-verifier 0.88, variance: high-fixed-or-cited, the same miss as in q013-smoke; review-adhoc-run-yes 0.97, variance: run-fresh-home-in-clone, a reviewer run form that the quick does not touch; eval spend about $37.30 of the $60 cap (q014-red $1.93, q014-green $2.10, q014-ac2 $1.19, a stopped first smoke $0.10, q014-smoke $32.02); manual check: `claude -p` running define on the sample milestone (this branch's `plugin/`, Opus 5.5, a fresh `planned` sample in a `mktemp -d` folder, removed after) wrote batch 1 in the no-ask form, letters for the rerun's `Answers:`, with no recommendations sentence (F-08 proven); budget cap $2

## AC tests

- 4230dde: eval-suite (q014-red) → 3 graders red: rest-meaning-text (define-long-batch: the reply line offers the phrase with no scope), rest-meaning-ask (define-interview: batch 1 never names the phrase), setup-text-no-rest (setup-brownfield-docs: the setup text batch offers the phrase); gate-text-no-rest green: the gate-1 text of that run already left the phrase out
- 85a99a0: eval-suite (q014-ac2) → green: af0ed10 already writes the sentence, with both scopes, in the last line (rest-meaning-text and rest-meaning-ask pass); gate-text-no-rest false fail: the gate-1 text quotes the user's reply ("Per your \"use your recommendations for the rest\", I took …"), and its last line offers nothing
- fe46f88: node q014-patterns.mjs on the q014-ac2 and q014-red batch texts → green: the narrowed AC-03 graders pass on the q014-ac2 gate text (last line "Reply here: A, or your changes.") and fail on the q014-red setup text (its last line offers the phrase); the smoke run reruns both cases

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | correctness | plugin/references/interview.md:16 | wrong-result: in `plan`, the fixed sentence says "ask no more interview questions", but the milestone split still comes | fixed in 4730509: `plan` adds "The milestone split still comes." |
| F-02 | Medium | medium | no | agent instructions | plugin/references/interview.md:16 | prompt-contradiction: the same `plan` split promise, from the instructions lens | fixed in 4730509, with F-01 |
| F-03 | Medium | medium | no | agent instructions | plugin/references/interview.md:16 | prompt-ambiguity: "the first question of the first batch" misses a first ask-tool batch that is not batch 1, unlike AC-02 | fixed in 4730509: "the first ask-tool batch of a session" (the line contradicted AC-02 as written) |
| F-04 | Low | medium | no | spec/intent | .specstral/architecture/commands.md:36 | plan-drift: the architecture and the prompt place the ask-tool sentence differently | fixed in 4730509, with F-03 |
| F-05 | Medium | medium | no | correctness | plugin/references/start.md:17 | regression: the no-ask pointer lost its `<plugin root>/references/` path, in a file that every command loads | fixed in 4730509: the full path is back, within the size cap |
| F-06 | Medium | high | no | test quality | evals/define-long-batch/case.yaml:46 | missing-ac-test: the AC-01 and AC-02 graders never check the "this batch" scope, and AC-01's never checks the last line | fixed in 85a99a0 (gate 3, D-02) |
| F-07 | Low | medium | no | test quality | evals/setup-brownfield-docs/case.yaml:115 | missing-ac-test: the AC-03 graders catch only the literal phrase, not a reworded offer | listed |
| F-08 | Low | medium | no | agent instructions | plugin/references/interview.md:16 | edge-path: "each text batch" also takes in the no-ask text form, whose rerun has no rule for the phrase | fixed in 4730509: the no-ask text form leaves the sentence out |
| F-09 | Low | low | yes | agent instructions | plugin/references/interview.md:16 | prompt-ambiguity: "each open question" also names the milestone open questions of `plan` | fixed in 4730509: "each question left unanswered, in that batch and in the later batches" |
| F-10 | Medium | high | no | test quality | evals/define-long-batch/case.yaml:51 | false-fail: gate-text-no-rest failed on a gate text that quotes the user's reply above a last line that offers nothing (q014-ac2) | fixed in fe46f88 (gate 3, D-03) |
| F-11 | Medium | medium | no | correctness | plugin/references/interview.md:16 | wrong-result: the `plan` addition "The milestone split still comes." also lands on the split batch itself (re-review of 4730509) | fixed in a304473: only the batches before the split batch get it |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Gate and `setup` text batches do not offer the phrase. | A gate acts only on a yes, and `setup` has no interview for the phrase to end (the user agreed in the session). | Keep the phrase on every text batch, with its meaning. |

## Learnings

- A "does not offer" grader on a text batch checks only its reply line: a gate that reports the recorded answers can quote the phrase of the user's reply above it (F-10).
