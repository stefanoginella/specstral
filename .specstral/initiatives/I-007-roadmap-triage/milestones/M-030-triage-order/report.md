---
id: M-030
---

## Checklist

- [ ] AC-01: triage shows one proposal and asks once; on yes, one `docs` commit of `roadmap.md` alone on the default branch, nothing pushed
- [ ] AC-02: changes in words give a new proposal and a new question; a no or no yes writes and commits nothing
- [ ] AC-03: from an initiative branch, the commit lands on the default branch, the start branch is checked out again, and an initiative-only backlog row is named as waiting
- [ ] AC-04: uncommitted changes stop the triage before any switch or write, with the changed files named
- [ ] AC-05: a rejected backlog row leaves each Next row that names it, and an emptied `Quick:` row leaves
- [ ] AC-06: a backlog row that is not due yet is in no proposed row and not rejected; a due one can be named and keeps its due field
- [ ] AC-07: with no way to ask, the proposal shows as text and nothing changes
- [ ] AC-08: an empty roadmap, or a proposal that changes no row, commits nothing
- [ ] review
- [ ] verify

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-09 | The always-on budget cap goes from 1,000 to 1,100 tok (`scripts/check-budget.ts`, `testing.md` `## Test levels`), so the `triage` description fits; B-191 closes | The user's pick (2026-12-09): the count includes user-only skill descriptions that no session loads, and the cap change reaches no eval case | Shorten the setup, plan, and quick descriptions (reaches about 60 eval cases); a minimal triage line plus a shorter setup description |
| D-10 | The eval runs of M-030 stay under a $60 cap: the 11 new cases once (3 runs for a case under 0.8), the core cases and the reached cases once, with room for fix loops | The user's pick (2026-12-09) | $90 (the new cases at 3 runs); $35 (little room for reruns) |

## AC tests

- ba6106b: each `evals/triage-*/scaffold.sh` once in a `mktemp -d` folder, its free graders on the state it leaves → red, `/specstral:triage` does not exist: AC-01 `triage-yes` no proposal, question, or `roadmap.md` commit; AC-02 `triage-changes` no second proposal, `triage-no` and `triage-no-yes` no proposal; AC-03 `triage-initiative-branch` no commit on main, no waiting row named; AC-04 `triage-dirty` no changed file named; AC-05 `triage-reject-named` no reject result; AC-06 `triage-due-rows` no commit, no due row named; AC-07 `triage-no-ask` no proposal text; AC-08 `triage-no-change` no proposal, `triage-empty` no answer (llm grader). The `max: 0` and unchanged-state graders pass by design. `check-evals.ts` passes; no paid run
