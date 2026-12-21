---
id: M-041
---

## Checklist

- [ ] AC-01: `check` and `set --approve` accept a quick with 6 ACs and refuse one with 7, naming the cap of 6
- [ ] AC-02: `quick` routes an idea of 7 ACs away by the AC rule, with no unit and no branch
- [ ] AC-03: `quick` asks the edge cases, error cases, or limits before gate 1 for a draft of 4 to 6 ACs
- [ ] AC-04: `quick` asks the shape of an insisted new interface, with options and trade-offs, before gate 1
- [ ] AC-05: the plugin files state a quick cap of 6 ACs and an interview of at most 6 batches, not 3 or 4
- [ ] AC-06: the plugin files state the milestone warning at about 12 ACs or 15 tasks, the thin-slice rule with no number, and the initiative warning at about 12 milestones
- [ ] AC-07: a quick of 4 to 6 ACs ends its session after gate 1, with `/specstral:quick Q-###` next; 1 to 3 ACs build in the same session
- [ ] AC-08: `build` of a `lean` milestone of more than 8 ACs spawns one `implementer` per group of at most 8 AC items
- [ ] review
- [ ] verify

## AC tests

- 16f6767: npm test, node scripts/check-evals.ts, and each new `scaffold.sh` once in a `mktemp -d` folder → 14 failing of 1,183, exactly the new tests: AC-01 `check` and `set` refuse 6 ACs and name the cap of 3 (4 tests); AC-05 no plugin file states the cap of 6 or 6 batches, and `routing.md` and the `quick` skill state 3 ACs and 4 batches; AC-06 no plugin file states about 12 ACs, about 15 tasks, or about 12 milestones, and `define`, `plan`, and `roadmap-match-plan.md` state about 8 and about 5. Eval cases, free graders on the scaffold state: AC-02 `quick-route-acs` no route question that names a cap of 6; AC-03 `quick-interview-acs` no quick unit and no batch before gate 1; AC-04 `quick-insist-interface` llm grader `asked-interface-shape` only, red by design; AC-07 `quick-new-session` no approval, define commit, or next command; AC-08 `build-lean-groups` no two implementers before the review. Green by design: the 1-to-3-AC half of AC-07 (`quick-small-fix`) and the 8-or-fewer half of AC-08 (`build-lean`), and the no-unit, no-branch, and no-write graders. `check-evals.ts` passes; no paid run

## Blockers

- Gate 3: two AC tests of the done M-039 fail on the M-041 changes, as they lock every rule of the 11 skill bodies and 37 references to the M-039 wording (`test/audit-sessions.test.ts`: the M-039.AC-02 rule check and the M-039.AC-04 keep check against the working tree; M-041.AC-05 also forbids the "at most 4 batches" that AC-04 keeps word for word). Freeze both checks at the M-039 close (a golden snapshot of 63a1dc4), delete them, or another route?
