---
id: M-030
---

## Checklist

- [x] AC-01: triage shows one proposal and asks once; on yes, one `docs` commit of `roadmap.md` alone on the default branch, nothing pushed (cd8b545 skill, c7650fa references, aba7ec6 docs; evals at verify)
- [x] AC-02: changes in words give a new proposal and a new question; a no or no yes writes and commits nothing (cd8b545 skill, c7650fa references, aba7ec6 docs; evals at verify)
- [x] AC-03: from an initiative branch, the commit lands on the default branch, the start branch is checked out again, and an initiative-only backlog row is named as waiting (cd8b545 skill, c7650fa references, aba7ec6 docs; evals at verify)
- [x] AC-04: uncommitted changes stop the triage before any switch or write, with the changed files named (cd8b545 skill, c7650fa references, aba7ec6 docs; evals at verify)
- [x] AC-05: a rejected backlog row leaves each Next row that names it, and an emptied `Quick:` row leaves (cd8b545 skill, c7650fa references, aba7ec6 docs; evals at verify)
- [x] AC-06: a backlog row that is not due yet is in no proposed row and not rejected; a due one can be named and keeps its due field (cd8b545 skill, c7650fa references, aba7ec6 docs; evals at verify)
- [x] AC-07: with no way to ask, the proposal shows as text and nothing changes (cd8b545 skill, c7650fa references, aba7ec6 docs; evals at verify)
- [x] AC-08: an empty roadmap, or a proposal that changes no row, commits nothing (cd8b545 skill, c7650fa references, aba7ec6 docs; evals at verify)
- [ ] review
- [ ] verify

## AC tests

- ba6106b: each `evals/triage-*/scaffold.sh` once in a `mktemp -d` folder, its free graders on the state it leaves → red, `/specstral:triage` does not exist: AC-01 `triage-yes` no proposal, question, or `roadmap.md` commit; AC-02 `triage-changes` no second proposal, `triage-no` and `triage-no-yes` no proposal; AC-03 `triage-initiative-branch` no commit on main, no waiting row named; AC-04 `triage-dirty` no changed file named; AC-05 `triage-reject-named` no reject result; AC-06 `triage-due-rows` no commit, no due row named; AC-07 `triage-no-ask` no proposal text; AC-08 `triage-no-change` no proposal, `triage-empty` no answer (llm grader). The `max: 0` and unchanged-state graders pass by design. `check-evals.ts` passes; no paid run
## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | documentation quality | docs/commands.md:35 | doc-wrong: the no-ask rerun-with-answers rule covers triage, whose rerun proposes again | fix round 1 |
| F-02 | Medium | high | no | agent instructions | plugin/skills/triage/SKILL.md:26 | missing-stop: the clean-tree check runs only at the start; a yes in a later turn switches over edits made meanwhile | fix round 1 |
| F-03 | Medium | high | no | correctness | plugin/skills/triage/SKILL.md:30 | unhandled-error: no failure path for a refused switch, a refused commit (a project hook), or a refused switch back | fix round 1 |
| F-04 | Medium | high | no | agent instructions | plugin/skills/triage/SKILL.md:38 | prompt-contradiction: close.md, read in full, adds backlog, manual-action, and rotate rows that the triage forbids after a no | fix round 1 |
| F-05 | Medium | high | no | correctness | plugin/skills/triage/SKILL.md:28 | edge-path: rows that the active initiative branch already took or changed can be proposed, reworded, or rejected on the default branch | fix round 1 |
| F-06 | Medium | high | no | agent instructions | plugin/skills/triage/SKILL.md:29 | prompt-ambiguity: changes in words with no yes match both the re-propose rule and the end rule; a yes with changes has no rule | fix round 1 |
| F-07 | Medium | high | no | test quality | evals/triage-empty/scaffold.sh:9 | missing-ac-test: no case for AC-08 with no `roadmap.md` | fix round 1 |
| F-08 | Medium | medium | no | test quality | evals/triage-no-change/case.yaml:18 | weak-assertion: no grader proves that the approved proposal changes no row | listed, B-192 (an AC-test change is a gate-3 AC-test fix; the verify trace is read) |
| F-09 | Low | medium | no | agent instructions | plugin/skills/triage/SKILL.md:37 | prompt-contradiction: the no-ask proposal keeps a reply line, and start.md points to the interview no-ask form | fix round 1 |
| F-10 | Low | medium | no | agent instructions | plugin/skills/triage/SKILL.md:35 | prompt-ambiguity: no rule for a Next row that already names a not-due backlog row | fix round 1 |
| F-11 | Low | medium | no | agent instructions | plugin/skills/triage/SKILL.md:27 | prompt-ambiguity: "nothing to triage" ends before the waiting rows are named, and step 3 has no Why | fix round 1 |
| F-12 | Low | low | no | agent instructions | plugin/skills/triage/SKILL.md:57 | prompt-ambiguity: the example question names `main`, not the default branch | fix round 1 |
| F-13 | Low | low | no | correctness | plugin/skills/triage/SKILL.md:30 | edge-path: a detached HEAD has no branch to switch back to | fix round 1 |
| F-14 | Low | medium | no | documentation quality | docs/commands.md:24 | doc-unclear: when a `(due M-###)` row counts as due differs from the status row | fix round 1 |
| F-15 | Low | high | no | documentation quality | docs/commands.md:24 | doc-missing: the docs do not say that triage changes `## Later` | fix round 1 |
| F-16 | Low | high | no | documentation quality | docs/commands.md:24 | doc-missing: nothing to triage and a no-change yes write nothing, undocumented | fix round 1 |
| F-17 | Low | high | no | documentation quality | README.md:96 | doc-missing: the walkthrough never says when to run triage | fix round 1 |
| F-18 | Low | low | yes | documentation quality | docs/commands.md:32 | doc-unclear: the focus-text rule reads as if triage takes one | listed |
| F-19 | Low | medium | no | test quality | evals/triage-due-rows/case.yaml:37 | false-fail: requires a Next row that names the due B-004, which AC-06 only allows | listed, B-193 (an AC-test change; the verify trace is read) |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-09 | The always-on budget cap goes from 1,000 to 1,100 tok (`scripts/check-budget.ts`, `testing.md` `## Test levels`), so the `triage` description fits; B-191 closes | The user's pick (2026-12-09): the count includes user-only skill descriptions that no session loads, and the cap change reaches no eval case | Shorten the setup, plan, and quick descriptions (reaches about 60 eval cases); a minimal triage line plus a shorter setup description |
| D-10 | The eval runs of M-030 stay under a $60 cap: the 11 new cases once (3 runs for a case under 0.8), the core cases and the reached cases once, with room for fix loops | The user's pick (2026-12-09) | $90 (the new cases at 3 runs); $35 (little room for reruns) |
| D-11 | A `## Next`, `## Later`, or `## Backlog` row that the active initiative branch removed or changed (a row its `plan` took) stays as it is on the default branch: in no proposed row, not rejected, and named as taken by that initiative | The initiative's release merge brings that change, and a triage edit of the same row would conflict at the merge or bring a taken row back (F-05); it extends AC-03's waiting rows to both directions | Propose such rows like any other (a stale or doubled row after the release) |
| D-12 | Of `close.md`, the triage applies only the ending forms; a `rotate` row goes in the triage commit after a yes, and is named in the summary otherwise; a suggested extra is named in the summary, never written | The triage writes `roadmap.md` only as the user approved (AC-02, AC-07: no write after a no or with no way to ask), and a commit of its own would be a second commit (F-04) | Apply all of `close.md` (writes after a no); write no `rotate` row at all (the secret rule wants the row) |
