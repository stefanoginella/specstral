---
id: M-031
---

## Checklist

- [ ] AC-01: a taken initiative row brings its named backlog rows (ranges expanded, gone IDs named); the plan commit removes them, except the rows left out
- [ ] AC-02: a row named by title or `B-###` is named as taken with no take question; the meaning-only matches are asked
- [ ] AC-03: plan with no input plans the first initiative row of `## Next`; with none, or no `roadmap.md`, it asks for the idea
- [ ] AC-04: the plan commit removes a taken `B-###` from every other Next or Later row (a range split), an emptied `Quick:` row leaves, an initiative row keeps its text; batch 1 names each change
- [ ] AC-05: a `Quick:` row matched by meaning is offered take or leave, leave recommended; an unmatched `Quick:` row is not named
- [ ] AC-06: a text batch holds the row question with lettered choices and the taken row; the no-ask rerun example answers the rows in words, and nothing is created
- [ ] review
- [ ] verify

## AC tests

- e8ac38d: each new or changed `evals/*/scaffold.sh` once in a `mktemp -d` folder, its regex graders on the state it leaves → red, no batch log before a run: AC-01 `plan-row-next`, `plan-row-later` the listed rows, the gone ID, the branch, the commit, the taken rows removed; AC-02 the taken-row graders of `plan-row-next`, `plan-row-later`, `plan-roadmap-match` (its Q-010.AC-01 and AC-03 graders changed and re-tagged), the meaning-only question; AC-03 `plan-row-no-input` the first initiative row taken, branch, commit; AC-04 `plan-row-next` the row-change names and the split range, the emptied `Quick:` row; AC-05 `plan-row-quick` take or leave, leave recommended; AC-06 `plan-row-text` the lettered row question, `plan-row-no-ask` the rerun answers. Pass by design: the main-unchanged and kept-row graders, and `plan-row-no-idea` (today's skill asks for the idea; it guards the change). `check-evals.ts` (203 cases) and `lint-prompts.ts` pass; no paid run
