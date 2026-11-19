---
id: M-005
changelog:
  - "Added: in a big existing project (over about 100k tokens of tracked text), `/specstral:setup` gathers the facts from your code with read-only explorer agents, so your session keeps its context for the questions; its summary names the agents and the measured size."
  - "Changed: `/specstral:setup` asks its two question batches with the question tool, one call each, and lists each found fact, doc, history item, and agent-file line on its own line, each fact with its source; with no question tool, it writes the same lines as text."
---

## Summary

Built: brownfield `setup` estimates the tracked text (`git grep -I` bytes ÷ 4) and, above 100k tokens, spawns read-only `explorer` agents (new agent, role `mechanical`) for the code facts; it reads the docs and agent files itself, finds a failed agent's facts itself (D-02), and its summary names the agents and the size. Batch 1 and batch 2 go through the ask tool, one call each, one fact, doc, history item, or agent-file line per line, each fact with its source; with no ask tool, the same lines as text. The spec first: `setup-and-plan.md`, `prompt-rules.md`, `project-files.md`; the line fixes moved to `doc-fates.md` `## Line fixes` (D-05). 3 new eval cases, graders in 4 others. Review: 4 findings, 3 fixed, 1 rejected. Gate 3: D-04 (batch-1 judge criteria by fact kind), after 2 prompt fixes the user chose first.

In `uat`: the 3-run rerun of the 15 other setup cases passed (each mean 0.8 or more, $24.31; the M-005 total $57.01 of the $60 cap); setup-no-ask-docs at 0.80, `text-batch-2` failed in all 3 runs on text that meets its criteria (B-047). The manual check (this branch's plugin through `claude --plugin-dir`, the setup-explore-agents sample project, about 150k tokens): 4 `explorer` agents at the `mechanical` role, no code read in the main session, batch 1 and batch 2 one ask-tool call each with one item per line, and the setup commit held each moved fact; the user found the long questions cramped in the ask tool (M-010).

## Checklist

- [x] AC-01: above 100k tokens, explorer agents give the code facts; the project files and `version_files` hold them; the summary names the agents and the size
- [x] AC-02: no explorer agent at or below 100k tokens, or in a greenfield project
- [x] AC-03: batch 1 in one ask-tool call, one found fact per line with its source file
- [x] AC-04: batch 2 in one ask-tool call, one line per doc, history item, and agent-file line
- [x] AC-05: above the limit, batch 2 lists each old doc with its fate, and the setup commit holds each moved fact in `.specstral/`
- [x] AC-06: with no ask tool, batch 1 and batch 2 as text, with the same questions, choices, and one item per line
- [x] review (1 combined reviewer, 1 fix round with a re-review; 4 findings: 3 fixed, 1 rejected)
- [x] verify: `npm run check` passes (281 tests, plugin and marketplace validate, budget ~895 tok, prompt lint 0); `specstral check M-005` 0 errors; bundle skipped: no `src/` change; smoke run of the 18 setup cases on 9375255, all at 0.8 or more except setup-no-ask (fixed below); after the batch-1 line fixes (ff6217b, d485da8, d32dd3b, 0800d17) and D-04: setup-no-ask-8 0.89 and setup-brownfield-docs-6 1.00 in 3 runs, setup-explore-agents-4 1.00 in 3 runs and -5 1.00 on the final state; total $32.70 of the $60 cap (`evals/results/m005`); 3-run rerun of the other 15 setup cases after these fixes skipped: the host's permission check blocked the full run, it would pass the cap left, and the fixes change only the batch-1 fact-line rule; setup-changelog-unchanged 0.91 (`no-history-question`, `summary-names-skipped`: the B-041 judge class); manual check skipped: it needs an interactive setup with the installed plugin, and the user runs it in `uat`; visual check skipped: no UI

## AC tests

- 66e44a5: `node scripts/eval-suite.ts --out evals/results/m005 --cap 22 --runs 1 --lanes 4 --tag smoke <the 7 cases>`, from a worktree at 66e44a5 → 3 cases red ($3.99): setup-explore-agents spawns no explorer agent and its summary gives no size (AC-01); setup-brownfield-docs puts the test command and the test path on one batch-1 line (AC-03); setup-no-ask writes batch 1 as a table with two facts in a row and rows with no source (AC-06). green: AC-02 (today's setup spawns no agent), AC-04 (batch 2 is one call with one item per line in 3 cases), AC-05 (the doc fates apply above the limit), and the no-ask batch 2 (setup-no-ask-docs); these guard what the change keeps. setup-doc-conflicts also failed `summary-names-skipped`, an M-003 grader, with the unchanged plugin
- 72fe317: the same driver, `--cap 60 --runs 3 --lanes 3`, cases setup-no-ask, setup-brownfield-docs, setup-explore-agents (D-04 criteria) → setup-no-ask 0.78 (2 of 3 runs: the default-branch line names no git command); setup-brownfield-docs 0.99, setup-explore-agents 1.00. After 0800d17: setup-no-ask-8 0.89, setup-brownfield-docs-6 1.00

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | correctness | .specstral/architecture/prompt-rules.md:33 | wrong-result: the return-shape rule names only the unit-record blocker and the interview fallback, not the D-02 fallback of setup | fixed in 5172668 |
| F-02 | Medium | medium | no | correctness | plugin/skills/setup/SKILL.md:35 | edge-path: a brownfield folder that is not a git repo measures 0 tokens after `git init`, so it never gets explorer agents | rejected: lean, confidence medium; the spec measures tracked text (D-03), so another measure departs from D-03 |
| F-03 | Low | medium | no | spec/intent | plugin/references/agents.md:27 | plan-drift: the Done-when line makes each second failed result a blocker, with no exception for setup | fixed in 5172668 |
| F-04 | Low | low | no | spec/intent | plugin/agents/explorer.md:19 | constitution-break: "a version flag" allows running a project binary, against "never run the project" | fixed in 5172668 |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-05 | The line-fixes block of `setup-and-plan.md` `## setup` moves to `doc-fates.md` `## Line fixes`, with a one-line link left behind | The new setup rules put `setup-and-plan.md` over its 12,000-char cap; the line fixes feed the same batch-2 question as the doc fates | Move `## setup` to its own area file: many references to `setup-and-plan.md` `## setup` would change |

## UAT log

- routed: long questions (the 19-line fact list of batch 1, the batch-2 doc fates) are cramped in the ask-tool popup; write a batch with long content as markdown text → M-010
- routed: the `text-batch-2` judge of setup-no-ask-docs fails batch-2 text that meets its criteria → B-047
- accepted: 2026-11-19

## Learnings

- A red run can run from a `git worktree` at the AC-test commit while the code is written, with the `--out` folder of the main repo; the worktree needs a `node_modules` link, because `scripts/eval-suite.ts` imports `scripts/build.ts`.
- In zsh, an unquoted `$cases` is one argument; pass the case names through `$(…)` or an array.
- The eval harness shows an `llm` judge vote with no reason. `claude -p --model claude-haiku-5-5` with the criteria and the grader evidence gives the reason (here: a default-branch line with no git command as its source).
