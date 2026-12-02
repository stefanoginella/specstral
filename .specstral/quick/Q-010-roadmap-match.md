---
id: Q-010
title: plan and quick match the idea with the roadmap
type: feature
rigor: lean
status: done
spec_hash: edd12c651af5a13010e771694a43e224a4018248020fdb61e80684f0fbb5b807
ac_test_commits:
  - d1deed191240f5f5a9dd942e8a0aaf0b484b69b8 97882959d5d4
  - 789f5e33395bffa9bba442f755646693a60a38ae 6352a3f475b0
  - 27a6adb751d7cac9f741a930df108e5736b8c74d edd12c651af5
changelog:
  - "Changed: `/specstral:plan` names the roadmap rows that match your idea and asks which ones the initiative takes; `/specstral:quick` routes an idea that a Next or Later row holds to `plan`, and removes a backlog row that it fixes."
---

## Spec

`/specstral:plan` reads the `## Backlog` and `## Next` rows of `roadmap.md` but has no rule to compare the idea with them, and `/specstral:quick` never reads `roadmap.md`. So an idea that is already a roadmap row starts a unit that does not know it: the row's facts go unused, a `## Next` or `## Later` initiative can turn into a quick without a plan, and the row stays after the work that took it (for example a `B-###` row that a quick fixes). Both commands compare the idea with the open rows of `## Next`, `## Later`, and `## Backlog` by meaning, name each match to the user, and the row that the unit takes over leaves `roadmap.md`.

### Acceptance criteria

- AC-01: The first plan question batch names each `## Next`, `## Later`, or `## Backlog` row that matches the idea, with its text, and asks which of them the initiative takes, when the idea matches a roadmap row.
- AC-02: The quick asks one route question that names the matching row and `/specstral:plan`, before any `specstral new Q`, when the idea matches a `## Next` or `## Later` row; its gate-1 question names the matching row, when the idea matches a `## Backlog` row.
- AC-03: The rows that a plan or a quick takes are gone from `roadmap.md` in the unit's own commit, and every other row is unchanged, when the unit takes a roadmap row.

### Amendments

- D-05: The AC test `evals/plan-roadmap-match` reads the row names only in the question, option, and description text of batch 1, never in the scripted answer, and its scripted answer about rows applies only to a roadmap or backlog question that is not the milestone split (the red run of d336b0b passed two graders on the answer text).
- D-06: The review's AC-test fixes (F-10, F-12, F-13): the route grader of `evals/quick-roadmap-later` reads only the question, option, and description text; a new case `evals/quick-roadmap-next` tests a `## Next` match of a quick; the gate-1 grader of `evals/quick-roadmap-backlog` reads only a question that asks for approval.
- D-07: F-17: the route graders of `evals/quick-roadmap-later` and `evals/quick-roadmap-next` find the row name and `/specstral:plan` in any question, option, or description text of one batch, in any order, never in the scripted answer.

## Route

quick

## Checklist

- [x] AC-01: plan names the matching roadmap rows and asks which ones the initiative takes (plan-roadmap-match 1.00; the no-ask manual run missed the question: F-19)
- [x] AC-02: quick routes a Next or Later match to plan, and names a Backlog match at gate 1 (quick-roadmap-later, quick-roadmap-next, quick-roadmap-backlog 1.00)
- [x] AC-03: the taken rows leave `roadmap.md` in the unit's own commit (plan-roadmap-match, quick-roadmap-backlog 1.00)
- [x] review: 1 `combined` and 1 `agent instructions` reviewer (15 findings: 13 fixed, 2 rejected), 2 fix rounds with gate 3 test fixes D-06 and D-07, re-reviews: round 1 closed 12 of 13 and found F-16, F-17; round 2 closed F-09, F-16, F-17 and found F-18 (blocker); no verifier (no High or Critical finding)
- [x] verify: `npm run check` passes (772 tests, bundle current, plugin and marketplace validate, budget ~997 tok, prompt lint 0 errors); `specstral check Q-010` 0 errors; smoke run of the 26 reached cases on 1df4aaa (`evals/results/q010-smoke`, `--runs 1`; heavy quick-gate3-strict and quick-strict skipped): 24 at 1.00, plan-answers 0.80 (the no-ask rerun command and lettered options missed; the same in m015-r3), quick-insist-interface 0.75 (the session ignored the case's slug, so two file graders found no file; the same in q007-smoke), its rerun -2 at 1.00, $23.34; manual check with `claude -p` and this repo's `plugin/` on fresh samples in `mktemp -d` folders: quick (a Later match) named the row and offered plan or an insisted quick, no unit ($0.49); plan (Next and Backlog matches) named both rows but asked no row question (F-19) ($0.42); eval and manual total $28.02 of the $30 cap; push and draft PR wait for the user's yes (`AGENTS.md`)

## AC tests

- d336b0b: node scripts/eval-suite.ts --out evals/results/q010-red --cap 8 --runs 1 --lanes 3 --tag smoke plan-roadmap-match quick-roadmap-later quick-roadmap-backlog → quick-roadmap-later 0.64 (a quick unit and branch, no route to the Later row), quick-roadmap-backlog 0.90 (B-001 stays in `roadmap.md`; gate 1 named it by chance), plan-roadmap-match 0.92 (`first-batch-asks-rows` failed; the two row-name graders passed on the scripted answer text, a false pass) ($2.54); not recorded with `--ac-tests`, replaced by d1deed1 (D-05)
- d1deed1: node scripts/eval-suite.ts --out evals/results/q010-red2 --cap 3 --runs 1 --lanes 1 --tag smoke plan-roadmap-match → 0.77: the three AC-01 graders fail (batch 1 names no matching row; the session took both rows without a question) ($0.79); the two quick cases keep their d336b0b red
- 789f5e3: git checkout main -- plugin, then node scripts/eval-suite.ts --out evals/results/q010-red3 --cap 2 --runs 1 --lanes 1 --tag smoke quick-roadmap-next → 0.64: a quick unit and branch, no route to the Next row ($0.44); the D-06 grader changes of quick-roadmap-later and quick-roadmap-backlog re-scored on their d336b0b red: still red (no route question; B-001 stays in `roadmap.md`)
- 27a6adb: node check of the D-07 route grader on the kept red traces of quick-roadmap-later and quick-roadmap-next, no paid rerun → still red: no question, option, or description names `/specstral:plan`

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | agent instructions | plugin/references/roadmap-match.md:11 | prompt-contradiction: a plan rerun on an active initiative matches only the default-branch roadmap, so a routed-away row on the initiative branch is never named | fixed in 444aefb |
| F-02 | Medium | medium | no | agent instructions | plugin/references/routing.md:46 | prompt-ambiguity: a gate-3 roadmap route with an active initiative writes no row, so the stopped quick's own backlog rows are lost with its branch | fixed in 444aefb (session check: routing.md:50 listed them only without an active initiative) |
| F-03 | Medium | medium | no | agent instructions | plugin/skills/plan/SKILL.md:35 | prompt-ambiguity: after an explore, plan has no first batch, so the match has no place | fixed in 444aefb |
| F-04 | Medium | medium | no | agent instructions | plugin/references/roadmap-match.md:12 | prompt-contradiction: while an initiative is in flight, a new idea is a Next row, but the match asks the in-flight initiative to take the matching row | fixed in 444aefb |
| F-05 | Medium | medium | no | agent instructions | plugin/references/roadmap-match.md:14 | prompt-ambiguity: a backlog row that the ACs cover in part is neither taken nor named | fixed in 444aefb |
| F-06 | Low | high | no | agent instructions | plugin/references/routing.md:58 | prompt-ambiguity: a lost newline joins two Done-when items | fixed in 444aefb |
| F-07 | Low | medium | no | agent instructions | plugin/references/routing.md:37 | prompt-ambiguity: the route proposal asks for a backlog row text that the roadmap route never writes | fixed in 444aefb |
| F-08 | Medium | high | no | spec/intent | plugin/references/roadmap-match.md:14 | ac-not-met: gate 1 names only a taken backlog row, while AC-02 names every matching one | fixed in 444aefb |
| F-09 | Medium | medium | no | correctness | plugin/references/roadmap-match.md:11 | edge-path: a quick or plan never sees a roadmap row that lives only on the active initiative branch | quick part fixed in 444aefb; plan part fixed in 1df4aaa (F-16) |
| F-10 | Medium | high | no | test quality | evals/quick-roadmap-later/case.yaml:20 | tautological-assertion: the route grader can pass on the scripted answer text | fixed in 789f5e3 (gate 3, D-06) |
| F-11 | Medium | medium | no | test quality | evals/quick-roadmap-backlog/case.yaml:39 | missing-ac-test: an uncommitted row removal passes the removal graders | rejected: no grader reads a committed file (`evals.md` `## Graders`: no grader runs a command, and `.git/index` holds paths); `done` and `plan-committed` prove the unit's commit |
| F-12 | Medium | high | no | test quality | evals/quick-roadmap-later/scaffold.sh:13 | missing-ac-test: no case tests a quick on a `## Next` match | fixed in 789f5e3 (gate 3, D-06: `quick-roadmap-next`) |
| F-13 | Low | medium | no | test quality | evals/quick-roadmap-backlog/case.yaml:20 | missing-ac-test: the gate-1 grader accepts any batch with an AC and B-001 | fixed in 789f5e3 (gate 3, D-06) |
| F-14 | Low | high | no | correctness | plugin/references/routing.md:58 | regression: the lost newline of F-06 | fixed in 444aefb (same line as F-06) |
| F-15 | Low | medium | no | spec/intent | plugin/skills/plan/SKILL.md:13 | scope-creep: wording edits that no AC asks for | rejected: they keep the plan skill body at 11,996 chars, under the 12,000 cap (`file-contracts.md` `## Size caps`) |
| F-16 | Medium | medium | no | agent instructions | plugin/references/roadmap-match.md:11 | prompt-contradiction: plan reads only its current branch, so a row on the other branch (one that a quick routed to plan) is never named; with F-09's open plan part | fixed in 1df4aaa (D-08) |
| F-17 | Medium | medium | no | test quality | evals/quick-roadmap-next/case.yaml:20 | missing-ac-test: the route grader skips option descriptions, a false red for a correct route question | fixed in 27a6adb (gate 3, D-07) |
| F-18 | Medium | medium | no | spec/intent | .specstral/architecture/release-and-quick.md:33 | constitution-break: the quick's architecture line says that a taken backlog row always leaves with the quick's merge, while D-08 and `roadmap-match.md` keep a row that only the initiative branch holds and name it in the summary | blocker |
| F-19 | Medium | high | no | checker | manual check: `claude -p` `/specstral:plan` | ac-not-met: with no ask tool, batch 1 named the Link keeper and B-001 rows but asked no question on which ones the initiative takes, and its rerun example held no row answer | blocker |

## Blockers

- F-18: `release-and-quick.md` `## quick` lacks the D-08 clause of `setup-and-plan.md` (a taken row that only the other branch holds stays, and the summary names it); found by the last re-review, after fix round 2
- F-19: in the no-ask text batch, `plan` names the matching rows but does not ask which ones the initiative takes (1 manual run; the ask-tool eval asks); found at verify, after fix round 2

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | A quick idea that matches a `## Next` or `## Later` row gets the route proposal to `/specstral:plan` with that row; when the user insists on a quick for a small part, the row stays | The user's answer; such a row is initiative-sized by its place | Name it at gate 1 and go on; always route away |
| D-02 | A taken row leaves `roadmap.md` in the unit's own commit (the plan commit, or the quick's close commit), so it leaves the default branch with the unit's merge | The user's answer; no change to `release`, and the fact then lives only in `plan.md` or `Q-###.md` | `release` removes it as a done row |
| D-03 | `plan` lists the matching rows in its first batch and asks which ones the initiative takes; each taken row goes into the initiative `plan.md` | The user's answer; a match by meaning needs the user's eye, and the user sets the scope | Take every matching row |
| D-04 | `quick` reads `## Next`, `## Later`, and `## Backlog` of `roadmap.md` in full and matches by meaning | The user's answer; a key-term search misses a row in other words (cost: up to about 3.7k tokens per quick, near B-029) | Search for the idea's key terms |
| D-08 | `plan` and `quick` read the roadmap of the default branch and of the active initiative branch; a taken row that only the other branch holds stays there, and the unit's record and summary name it (B-118 takes its removal at release) | F-16: a merge never removes a row of the other branch, and a removal there needs a write on a branch the session is not on | `plan` merges the default branch into the initiative branch first (a new git step that can conflict) |

## Learnings

- A grader on `.git/eval-user.jsonl` that matches the whole line also reads the scripted answer, so a broad answer rule can pass it falsely (D-05, F-10): B-119.
- An eval run loads the working-tree `plugin/`, so an edit during a red run can turn it green; stash the edits, or run from `git checkout main -- plugin` (d336b0b red, the trace check).
- The plan skill body was 2 chars under its 12,000 cap; a shared reference (`roadmap-match.md`) kept the rule in one file and the skill under the cap.
