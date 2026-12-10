---
id: M-031
---

## Checklist

- [x] AC-01: a taken initiative row brings its named backlog rows (ranges expanded, gone IDs named); the plan commit removes them, except the rows left out (9df5b3b, 8004377, f6b87b1, f467324; evals at verify)
- [x] AC-02: a row named by title or `B-###` is named as taken with no take question; the meaning-only matches are asked (9df5b3b, 8004377, f6b87b1, f467324; evals at verify)
- [x] AC-03: plan with no input plans the first initiative row of `## Next`; with none, or no `roadmap.md`, it asks for the idea (9df5b3b, 8004377, f6b87b1, f467324; evals at verify)
- [x] AC-04: the plan commit removes a taken `B-###` from every other Next or Later row (a range split), an emptied `Quick:` row leaves, an initiative row keeps its text; batch 1 names each change (9df5b3b, 8004377, f6b87b1, f467324; evals at verify)
- [x] AC-05: a `Quick:` row matched by meaning is offered take or leave, leave recommended; an unmatched `Quick:` row is not named (9df5b3b, 8004377, f6b87b1, f467324; evals at verify)
- [x] AC-06: a text batch holds the row question with lettered choices and the taken row; the no-ask rerun example answers the rows in words, and nothing is created (9df5b3b, 8004377, f6b87b1, f467324; evals at verify)
- [ ] review
- [ ] verify

## AC tests

- e8ac38d: each new or changed `evals/*/scaffold.sh` once in a `mktemp -d` folder, its regex graders on the state it leaves → red, no batch log before a run: AC-01 `plan-row-next`, `plan-row-later` the listed rows, the gone ID, the branch, the commit, the taken rows removed; AC-02 the taken-row graders of `plan-row-next`, `plan-row-later`, `plan-roadmap-match` (its Q-010.AC-01 and AC-03 graders changed and re-tagged), the meaning-only question; AC-03 `plan-row-no-input` the first initiative row taken, branch, commit; AC-04 `plan-row-next` the row-change names and the split range, the emptied `Quick:` row; AC-05 `plan-row-quick` take or leave, leave recommended; AC-06 `plan-row-text` the lettered row question, `plan-row-no-ask` the rerun answers. Pass by design: the main-unchanged and kept-row graders, and `plan-row-no-idea` (today's skill asks for the idea; it guards the change). `check-evals.ts` (203 cases) and `lint-prompts.ts` pass; no paid run

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | documentation quality | README.md:71 | doc-wrong: the no-input plan is stated without its conditions (no initiative in flight; no initiative row asks for the idea) | fixed in ef32f94 |
| F-02 | Low | medium | no | documentation quality | docs/commands.md:18 | doc-unclear: "in flight" is undefined, and the in-flight no-input run is not described | fixed in ef32f94 |
| F-03 | Low | medium | no | documentation quality | docs/commands.md:18 | doc-missing: the effect of take on a matched `Quick:` row and the range split | fixed in ef32f94 |
| F-04 | Medium | medium | no | agent instructions | plugin/references/roadmap-match.md:13 | prompt-ambiguity: "names a row by its title" has no limit, so a title word in an idea takes the row with no question; a backlog row has no title | fixed in e22917f |
| F-05 | Medium | medium | no | agent instructions | plugin/references/roadmap-match.md:13 | prompt-contradiction: a `Quick:` row named by title is both taken with no question and offered take or leave | fixed in e22917f |
| F-06 | Medium | medium | no | agent instructions | plugin/references/roadmap-match.md:15 | prompt-ambiguity: with no other match there is no row question, which holds the backlog-row list and the row changes | fixed in e22917f |
| F-07 | Medium | medium | no | agent instructions | plugin/references/roadmap-match.md:12 | prompt-contradiction: "one row question" cannot hold a multi-select and a take-or-leave per `Quick:` row in 2-4 options | fixed in e22917f |
| F-08 | Medium | medium | no | agent instructions | plugin/references/roadmap-match.md:14 | prompt-contradiction: on an explore branch, the no-input rule takes a Next row in place of the explore's idea | fixed in e22917f |
| F-09 | Medium | medium | no | agent instructions | plugin/references/roadmap-match.md:12 | prompt-contradiction: while an initiative is in flight, a named row is taken with no question against the in-flight rule | fixed in e22917f (D-06) |
| F-10 | Low | low | no | agent instructions | plugin/references/roadmap-match.md:23 | prompt-contradiction: a named due row gets both no question and the due question | fixed in e22917f |
| F-11 | Low | medium | no | agent instructions | plugin/references/roadmap-match.md:18 | prompt-ambiguity: the no-ask rerun of a no-input run need not name the taken row, so the rerun loses it | fixed in e22917f |
| F-12 | Low | medium | no | agent instructions | plugin/references/writers.md:11 | prompt-ambiguity: the plan writer part omits the removal of an emptied `Quick:` row that the plan did not take | fixed in 8190611 |
| F-13 | Low | low | no | agent instructions | plugin/skills/plan/SKILL.md:58 | prompt-ambiguity: the shortened line drops "table" from the `## Decisions` form | listed: the skill is 2 chars under its 12,000-char cap |
| F-14 | Medium | high | no | test quality | evals/plan-row-next/case.yaml:64 | grader-false-pass: the Tag pages change grader passes on the row's own text | listed, B-198 (an AC-test change is a gate-3 AC-test fix; the verify trace is read) |
| F-15 | Medium | high | no | test quality | evals/plan-row-next/case.yaml:69 | grader-false-pass: the emptied `Quick:` row grader passes on any mention of the row | listed, B-198 (as F-14) |
| F-16 | Medium | medium | no | test quality | evals/plan-row-next/case.yaml:59 | grader-false-pass: the Search change grader passes on a 300-char window around B-003 | listed, B-198 (as F-14) |
| F-17 | Medium | medium | no | test quality | evals/plan-row-quick/case.yaml:40 | grader-false-pass: the leave-recommended grader accepts any question's Leave or Keep option | listed, B-199 (as F-14) |
| F-18 | Medium | medium | no | test quality | evals/plan-row-next/case.yaml:105 | missing-edge-case: no case for an initiative row that loses all its IDs | listed, B-200 (an AC-test change) |
| F-19 | Low | low | no | correctness | plugin/references/roadmap-match.md:17 | edge-path: a matched `Quick:` row that the commit empties anyway is still offered leave | fixed in e22917f |
| F-20 | Low | low | no | simplicity | plugin/skills/plan/SKILL.md:13 | scope-creep: four rewordings unrelated to M-031 | rejected: they keep the skill under its 12,000-char lint cap after the D-02 pointer, with the same meaning (the agent instructions lens read them) |
| F-21 | Low | medium | no | test quality | evals/reach-hubs.json:504 | missing-edge-case: the roadmap writer entry leaves out plan-row-no-input and plan-roadmap-match | fixed in 4399ab6 |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-06 | While an initiative is in flight, a row that the input names is taken with no question only when the run adds it to the in-flight initiative; else the in-flight rule holds (no second Next row, the user adds the idea) | The spec's D-01 does not address an in-flight run, and the Q-010 rule for it stays (F-09) | Take the named row into the in-flight initiative with no question |
| D-07 | `evals/quick-roadmap-backlog` keeps its Q-010.AC-03 graders: M-031.AC-04 supersedes that AC for the plan commit only, and the quick side is M-029's | Its graders test quick behavior that M-031 does not change, and a change would reach that case for nothing | Re-tag them M-031.AC-04 |
| D-08 | The eval runs of M-031 stay under a $40 cap: the 8 M-031 cases (3 runs for a case under 0.8), the other plan cases, and the core cases once; the define, quick, triage, and release cases that only the Goal and Done-when lines of `roadmap-match.md` reach are left out | The user's pick (2026-12-10): the plan rules are the only behavior change, and the full suite runs every reached case before the release | Every reached case once ($75); the M-031 and core cases only ($25) |
