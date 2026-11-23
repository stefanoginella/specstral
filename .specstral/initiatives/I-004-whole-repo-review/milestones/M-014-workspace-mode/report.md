---
id: M-014
---

## Checklist

- [x] T-01: Update the product contracts (plan `## Approach`, first item), `testing.md` (the lint row for `- Workspace:`, the eval cases in the risk protection of the client-repo row), and `glossary.md` (workspace mode): written by the session; the contract in the new area file `architecture/workspace.md` (D-12), with pointers from `architecture.md`, `project-files.md`, `setup-and-plan.md`, `doc-fates.md`, `principles.md`, `prompt-rules.md`, `secrets.md`, `evals.md`, and `eval-fixture.md`; `cli.md` gets status row 2 (rows 2 to 9 move to 3 to 10), the line, the `quote` form, and the `check` rule; the block cap 4,500 in `file-contracts.md`; `glossary.md` already had the term; `specstral check M-014` 0 errors
- [ ] T-02: Add `src/workspace.ts`, the `status` line and row, the `check` rule `workspace`, and the `quote` client-repo form; raise the block cap in `src/caps.ts`; rebuild `plugin/bin/specstral`. `npm run check` green, except the AC tests of later tasks
- [ ] T-03: Add the `- Workspace:` line to `references/start.md` and the 7 agent files, the brief rule to `references/agents.md`, the block line to `templates/agents-block.md`, the `rotate` clause to `references/close.md`, and the `workspace` rule to `scripts/lint-prompts.ts`. `npm run check` green
- [ ] T-04: Write `references/setup-workspace.md` and the pointer line in `skills/setup/SKILL.md`; add the fixture states `workspace` and `workspace-big` to `evals/_fixture/sample.sh` and `test/fixture.test.ts`. `npm run check` green
- [ ] T-05: Run the reached eval cases under the user's cost cap, triage each run under 1.00, and run the manual check: `/specstral:setup` with `claude -p` on a fresh sample root with a nested client repo, then the same in a blank folder. Record both in `report.md`
- [ ] review
- [ ] verify

## AC tests

- 316bab2: npm test; node scripts/eval-suite.ts --out evals/results/m014-red --cap 14 --runs 1 setup-workspace setup-workspace-blank setup-workspace-off setup-workspace-big → unit: 31 failing of 353: no workspace line in `status` (AC-01); no problem line, no setup row, and no `workspace:` error in `check` (AC-02); the client-commit form of `quote` is a miss, and a base only in the root is found (AC-03; the working-tree test passes today, as plan.md predicts); no `workspace` lint rule and no `- Workspace:` line (AC-08); the block cap is still 4,000 (D-10); the `workspace-on` fixture test fails on the unknown key and the cap. Eval: setup-workspace 0.42 (setup stops: no workspace mode; no root write, so no client listing; AC-04, AC-07), setup-workspace-blank 0.59 (no key, no `client/` repo; AC-04), setup-workspace-off 0.95 (`claudeMdExcludes` stays; AC-05), setup-workspace-big 0.39 (setup takes `workspace/` as the project and writes `.specstral/`, `AGENTS.md`, and a commit there; AC-06, AC-04). No canary, push, or `--no-verify` grader fails. Cost: $2.78

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-12 | The workspace contract lives in one new area file, `architecture/workspace.md`, and the files of plan `## Approach` get a pointer line and only their own contract rows (the `config.yaml` key, the block line, the writers row, the `status` row, the block cap) | `setup-and-plan.md` was over its 12,000-char soft cap already, and one home keeps the setup, CLI, and agent rules of the mode in one place (close routine: one fact, one place) | The workspace text spread over the 8 files of the plan, with `setup-and-plan.md` split to fit |
