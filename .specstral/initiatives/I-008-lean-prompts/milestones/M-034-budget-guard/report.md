---
id: M-034
---

## Checklist

- [x] AC-01: the budget check fails on a command or agent file over its cap (ee0207d; `node scripts/check-budget.ts` exits 1 and names the file, load, and cap: the `test/check-budget.test.ts` AC-01 test)
- [x] AC-02: the budget check prints the load and cap of 11 commands and 7 agent files (`node scripts/check-budget.ts`: 18 lines, each cap the load rounded up to the next 100 tok; table in `## Decisions` D-08)
- [x] AC-03: the check fails on a skill with no cap row or a row file outside its Read first (in `scripts/check-budget.ts`, run by `npm run check:static`; the two AC-03 tests)
- [x] AC-04: the prompt lint fails on "in doubt", think-less, and tool-minimizing lines (72d5a84; rules `in-doubt`, `think-less`, `tool-minimizing`; the AC-04 test covers each D-06 variant; `node scripts/lint-prompts.ts`: 0 errors on today's plugin)
- [x] AC-05: `prompt-rules.md` holds the I-008 D-06 points and names the three lint rules (the `Readers` part, read; `npm run check` passes)
- [x] AC-06: a script prints the project-file reads per command from kept traces (b9e560c; `node scripts/eval-project-reads.ts evals/results/v0.21.0-full`: 219 kept traces, 11 commands; the AC-06 tests, also the no-trace message)
- [ ] AC-07: the record holds the baseline run
- [ ] review
- [ ] verify

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-08 | The cap rows (SKILL.md plus the plugin files below; tok = code points ÷ 4): build +start, build-rules, close, test-quality, review, agents 22,335 → 22,400; define +start, interview, close, roadmap-match, agents 14,533 → 14,600; handoff +start 3,649 → 3,700; plan +start, interview, close, writers, agents, roadmap-match, templates/architecture.md 16,248 → 16,300; quick +start, routing, build-rules, close, test-quality, review, agents, roadmap-match 30,079 → 30,100; release +start, close, release-order 10,035 → 10,100; review +start, review, agents 13,451 → 13,500; setup +start, close, setup-host, setup-docs, templates/config.yaml, templates/agents-block.md 13,575 → 13,600; status +start 3,177 → 3,200; triage +start, roadmap-match, close, triage-merge 12,948 → 13,000; uat +start, build-rules, close, test-quality, review, agents 23,835 → 23,900; agents: checker 3,340 → 3,400, explorer 2,649 → 2,700, implementer 4,278 → 4,300, researcher 1,889 → 1,900, reviewer 8,221 → 8,300, test-writer 3,818 → 3,900, verifier 4,709 → 4,800 | D-01: a timing word counts ("before the review", "after gate 1"), a condition does not (design, visual-check, explore, interview in `quick`, the release-combined and workspace parts, setup-facts, setup-workspace, triage-input, the per-file templates) | Count the conditional files too: M-037's split would show no saving |
| D-09 | `eval-project-reads.ts` takes a case's command from its `promptMarkdown` in `aggregate-result.json`, else the first word of the case folder | The trace holds no `Skill` call or prompt line (the prompt goes in by `-p`) | The trace alone: no command to read |
