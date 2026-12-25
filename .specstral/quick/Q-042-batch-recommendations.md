---
id: Q-042
title: remove the recommendations phrase
type: feature
rigor: lean
status: released
spec_hash: ba9513effc73bae88bd14a44d583075e33b8faaa70f27a2300b46f4ef1b2e00a
ac_test_commits:
  - 0899d5b0db40aaa786652e36be9748c3e52367a0 ba9513effc73
changelog:
  - "Removed: interview questions no longer offer the phrase \"use your recommendations for the rest\". Say in your own words what the agent may choose: the approval question of `define` and `quick`, and the summary of `plan`, show each decision."
---

## Spec

An interview batch offers the phrase "use your recommendations for the rest". The phrase confuses: "the rest" also covers later batches that the user has not seen, and the long sentence of Q-014 did not solve that. The session understands the same wish in the user's own words, so no batch offers a phrase for it, and the prefix that marked such choices leaves too. The reply itself keeps working (M-010.AC-04 stays). The quick takes B-181: its cause, the sentence "The milestone split still comes." in a first-batch question of `plan`, leaves with the phrase.

### Acceptance criteria

- AC-01: No interview batch offers "use your recommendations" or another ready phrase that ends the interview, in its reply line or in a question, when a `plan`, `define`, or `quick` batch goes as text or through the ask tool (supersedes Q-014.AC-01) (supersedes Q-014.AC-02).
- AC-02: No `D-##` row starts its Why with `Recommended, not asked:`, and gate 1 shows the decisions that the user left to the session like each other decision, when the user leaves questions to the session in their own words.

## Route

quick

## Checklist

- [x] AC-01: no interview batch offers a phrase that ends the interview
- [x] AC-02: no decision has the "not asked" prefix, and gate 1 shows each one
- [x] review: lean, the combined, agent-instructions, and documentation lenses; 14 findings, 8 fixed in 1 fix round, 2 rejected, 4 Low listed; the re-review closed every fixed finding and found nothing new
- [x] verify: `npm run check` passes (1,461 tests; prompt lint 0 errors); CI green on PR #63 at 6abab0d; `specstral check Q-042` 0 errors, after `evals/reach-map.json` was put back to its AC-test commit until `set done` (Learnings); no `src/` or version change, so no bundle commit; evals $67.80 of the $85 cap: red $2.63 (q042-red), green $2.57 (q042-green), the 3 cases of the fix round $1.75 (q042-fix1), 100 smoke cases $59.34 (q042-smoke), 3 more runs of `plan-design` $1.51 (q042-rerun); of the 103 cases on the final prompts, 102 are at 0.8 or more on the first run, 92 at 1.00; `plan-design` 0.70, then 1.00 in 3 runs: the session wrote the plan file with `status: planned` over the state of the CLI, so it got new IDs (variance); misses at or over 0.8: `define-interview` 0.91 (one why clause with no source, variance), `define-approve` 0.93 (`thin-slice`, the same in the last 3 full suites), the 8 others are false fails (B-161, B-297); manual check: `claude -p` running define on a fresh `planned` sample in a `mktemp -d` folder with this branch's `plugin/` ($0.89): batch 1 offers no phrase, and after "Pick the others yourself, I don't want to answer anything else" it asked nothing more and showed all 6 `D-##` rows at gate 1, with no prefix in the file

## AC tests

- 0899d5b: node scripts/eval-suite.ts --out eval-results/q042-red --cap 5 --runs 1 --lanes 2 plan-interview define-long-batch define-interview quick-interview-acs → 6 graders red in 4 cases ($2.63): each batch still offers the phrase (`no-end-phrase` in 3 cases, `no-end-phrase-text`), the rows still have the prefix (`rows-no-mark` in 2 cases), and gate 1 marks decisions as not asked (`gate-no-mark`); `gate-shows-each-decision` is green, because gate 1 already shows each row

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | correctness | plugin/references/interview.md:16 | regression: after a stop and a rerun, no file says which choices the user left to the session, so the `plan` summary cannot name them | fixed in 6abab0d (D-04): the summary lists each new decision; proven by `plan-resume` `summary-lists-decisions` (q042-fix1) |
| F-02 | Medium | high | no | agent instructions | plugin/skills/plan/SKILL.md:82 | prompt-contradiction: the summary item needs the fact that F-01 names | fixed in 6abab0d, with F-01 |
| F-03 | Medium | medium | no | documentation quality | README.md:89 | doc-wrong: the README and `docs/commands.md` promise what F-01 breaks | fixed in 6abab0d, with F-01 |
| F-04 | Medium | medium | no | correctness | plugin/references/interview.md:16 | edge-path: the rule does not say if "you decide the rest" covers only the shown batch or the whole interview (also the agent instructions lens) | rejected: by D-01 the user's own words set what they cover; `define-long-batch` passes (q042-green); the why in `commands.md` that pointed to one reading: fixed in the close commit |
| F-05 | Medium | high | no | test quality | evals/define-long-batch/case.yaml:45 | missing-ac-test: in a text batch, only the last line is checked, so an offer above it passes | fixed in 6abab0d: `define-partial-reply` `no-end-phrase-batch1` reads the whole text of batch 1 (q042-fix1; fails on 7 old runs) |
| F-06 | Medium | medium | no | test quality | evals/plan-interview/case.yaml:31 | missing-ac-test: the AC-02 cases send only the old phrase, not the user's own words | fixed in 6abab0d: `define-no-due-rows` `rows-no-mark`, with other words of the user (q042-fix1; fails on 4 old runs) |
| F-07 | Medium | low | no | correctness | evals/plan-interview/case.yaml:61 | regression: `project-files-before-split` fails in q042-green | rejected: the trace shows the project files written before the split question, by a loop (`open(f'.specstral/{k}.md','w')`) that the grader does not match: a false fail |
| F-08 | Low | high | no | test quality | evals/define-interview/case.yaml:36 | missing-ac-test: the `no-end-phrase` patterns miss some reworded offers (`Reply "defaults" to accept every recommended option`) | listed |
| F-09 | Low | medium | no | test quality | evals/quick-interview-acs/case.yaml:42 | missing-ac-test: no grader checks AC-02 at gate 1 of `quick` | listed |
| F-10 | Low | medium | no | agent instructions | plugin/references/start.md:23 | prompt-contradiction: "ask again only the questions it leaves unanswered" does not leave out the questions that the user left to the session | fixed in 6abab0d |
| F-11 | Low | medium | yes | agent instructions | plugin/references/interview.md:16 | prompt-ambiguity: the R file of an explore has no decisions table, so a choice left to the session has no place there | listed |
| F-12 | Low | high | no | documentation quality | docs/commands.md:61 | doc-missing: no user doc says that `plan` still asks the milestone split | fixed in 6abab0d |
| F-13 | Low | medium | no | documentation quality | docs/commands.md:61 | doc-unclear: "gate 1" is no term of the user docs | fixed in 6abab0d |
| F-14 | Low | medium | no | documentation quality | README.md:89 | doc-wrong: the summary of an explore does not name such choices (with F-11) | listed |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | No phrase at all: the user says in their own words what the session may choose | The user's choice: a modern model does this when asked, and a phrase needs an explanation | "Use your recommendations" for the shown batch only |
| D-02 | The mark `Recommended, not asked:` leaves too | The user's choice: gate 1 already shows each decision | Keep the mark for questions that the user never saw |
| D-03 | The `plan` summary still names the choices that the user left to the session | `plan` has no gate 1, so its summary is the user's only view of them | Name none |
| D-04 | The `plan` summary lists each `D-##` row that the plan commit adds, so also the choices of D-03 | No row has a mark (D-02), so after a stop no file says which choices the user left to the session (F-01) | Keep that fact in the draft, which is a mark again |

## Learnings

- An AC-test commit leaves out `evals/reach-map.json`: the eval driver changes it on each run, and the tamper check then reports a changed AC test until `set done`.
- A removed line of a hub file whose start the hub map no longer names reaches every reader of that file. The dry run named 14 such cases here, and the smoke run left them out, because the cases of the renamed entry already grade the rule.
