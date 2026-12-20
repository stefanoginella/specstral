---
id: M-039
title: audit sessions
type: feature
rigor: lean
uat: no
status: building
spec_hash: b1b2facea00f8b3bbe78c4bf4d511bd50e4cb187f130d98259c764926948b8ed
ac_test_commits:
  - dd038c5b35abc28f2a2dfa20436a781667a3d1a8 b1b2facea00f
---

## Goal

The skills and references are the prompt text that a Specstral session reads: 11 skill bodies and 37 reference files, 429 kB on 2026-12-20, with command loads from 2,934 (`status`) to 23,283 tokens (`quick`) by `node scripts/check-budget.ts`. Much of it was written for earlier models: thinking and verify lines that an Opus reader does not need, step lists where a goal would do, generic quality lines, and cautions whose reason no longer holds (`architecture/prompt-rules.md` `Readers`, I-008 D-06, R-010). This milestone audits each skill and reference by its reader, the session on the user's Opus or Fable model, and cuts what that reader does not need, while the contracts (sections, frontmatter, IDs, CLI calls, gates, confirmation rules) and the lint-equal safety lines stay. A cut is evidence-led (I-008 D-02): no eval case may end worse than its M-034 baseline. It serves the user of every command, through a session that loads less text and keeps its rules sharper, and the maintainers, who edit a shorter prompt (B-236).

## Scope

- Each skill body and reference file of `plugin/skills/` and `plugin/references/`, judged by its reader (B-236, I-008 D-06).
- Cut: rules the model follows unprompted, step lists that are no contract order, verify and thinking lines, and cautions whose reason no longer holds; a "never" line gets its scope and reason (`prompt-rules.md` `Readers`).
- Stay: the contracts (sections, frontmatter, IDs, CLI calls, gates), the confirmation rules, the named early stops of unattended commands, and the lint-equal lines.
- The command caps of `node scripts/check-budget.ts` follow each load that drops (M-037 D-05, D-05 here).
- A cut list in the milestone record: each rule cut since the base commit 2185ecd, with its file, its category, and its reason (D-04).
- A spec line of `.specstral/architecture/` that points to a plugin section whose rule a cut changes: the spec line changes first, in the same branch (`AGENTS.md` `## Product`).
- The old AC tests that pin today's wording (M-037.AC-03, M-038.AC-03) follow AC-02 (D-04).

## Out of scope

- The agent files and the template comments: M-040.
- The model roles (B-059, B-242): M-040 leaves them out too.
- The unit size caps: M-041.
- The heavy eval cases: the full suite before the release runs them (D-03, I-008 D-04).

## Acceptance criteria

- AC-01: `node scripts/check-budget.ts` prints, for each of the 11 commands, a load below its load at commit 2185ecd (`build` 17,320, `define` 11,407, `handoff` 3,379, `plan` 15,329, `quick` 23,283, `release` 9,725, `review` 12,800, `setup` 13,201, `status` 2,934, `triage` 8,792, `uat` 19,000 tokens), each command cap equals its new load rounded up to the next 100 tokens, and each reference cap of `REFERENCE_CAPS` whose file shrank equals its new size rounded up the same way, when it runs on the plugin of this milestone.
- AC-02: Each rule of a skill body or reference file at commit 2185ecd is in exactly one plugin skill or reference file, changed only in its pointers to other rules or by the scope and reason that AC-05 adds, or is named in the milestone record's cut list with its file, its category (a thinking or verify line, a step list that is no contract order, a generic quality line, a rule the model follows unprompted, a caution whose reason no longer holds, or a rule that the CLI or the lint enforces), and its reason, when the plugin is compared with that commit (supersedes M-037.AC-03) (supersedes M-038.AC-03).
- AC-03: Each rule in the cut list that cites a record at commit 2185ecd (a unit, finding, backlog, research, or eval case ID) names, as its reason, the CLI check or lint rule that now enforces it, when the cut list is read.
- AC-04: Each of the 11 skill bodies still holds, word for word except its pointers, each gate with the answer it waits for, each `specstral set` call, each confirmation rule (an `--approve`, a push, a merge, a live write), each lint-equal line, each named early stop of `build` and `quick`, one line per step of each order that is a contract, and its `## Stop and ask when` list, when compared with commit 2185ecd.
- AC-05: Each line of a skill body or reference file that holds "never" names its scope and its reason in the same line or in that item's Why, except a line that AC-04 keeps word for word, when the plugin files are read.
- AC-06: Each smoke case that the change reaches and each core case scores at least its M-034 baseline score (`evals/results/m034-baseline`) at one run, or a mean of at least that score minus 0.10 at 3 runs, when they run at the end of the build on the plugin of this milestone (D-03, D-07).
- AC-07: The first interview batch of `define`, `plan`, and `quick` asks only what the input and the project files do not answer, each question with its options and the recommended option first with its why, and the record holds each batch, when the build session runs each command once with `claude -p` on a fresh sample project with the plugin of this milestone (D-06).

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The audit takes each of the 11 skill bodies and 37 reference files | The user's choice in batch 1: `start.md` and `close.md` reach every eval case, so a partial audit saves no eval cost | Only the files that count in a command load; the same scope split into two milestones |
| D-02 | A rule leaves by the reader categories of `prompt-rules.md` `Readers` (thinking and verify lines, step lists that are no contract order, generic quality lines, cautions whose reason no longer holds); a line that cites a record (a unit, finding, backlog, or eval ID) stays unless the CLI or the lint now enforces it; the end-of-build eval run judges the result | The user's choice in batch 1: I-008 D-02, and B-102 showed that a record-backed line was needed | An eval run per candidate cut (hundreds of runs); the categories only, record-cited lines cut too |
| D-03 | The end-of-build eval run: the smoke cases that the change reaches (about 207, the heavy cases left out) plus the core cases, 1 run, 3 runs for a case below its baseline; about $180–220 | The user's choice in batch 1: the smoke-suite rule of `testing.md` `## Rules`; the full suite before the release runs the heavy cases (I-008 D-04) | Every case, heavy ones included (about $230–280); the core cases plus a sample per changed file (breaks I-008 D-04) |
| D-04 | A rule gone since the base commit is named in the milestone record's cut list with its file, its category, and its reason; a moved rule still has exactly one home; this supersedes M-037.AC-03 and M-038.AC-03, whose tests pin today's wording | The user's choice in batch 1: each cut stays traceable (I-008 D-02), and a test can check the list | Supersede them with no cut list; keep them and cut no text that they pin |
| D-05 | Each of the 11 command loads ends below today's, and its cap follows the new load; no number | The user's choice in batch 2: I-008 D-02 rejected a size target, and an audit of every file must shrink every load | Each load at least 15% below today's (pushes cuts that the evidence does not back); only no load above its cap (a no-op audit passes) |
| D-06 | The manual check runs `define`, `plan`, and `quick` once each with `claude -p` on a fresh sample project, and records the first interview batch | The user's choice in batch 2: the evals cannot judge interview quality (`testing.md` `## Not tested`), and the cuts change the wording of `interview.md`, `start.md`, and `close.md` | None, as M-037 and M-038 (they moved text, this milestone changes it); one run per command (more time and cost) |
| D-07 | An eval case passes at its M-034 baseline at 1 run, or at a mean of at least the baseline minus 0.10 at 3 runs | The user's choice in batch 2: M-037 and M-038 used it, and one run varies (`testing.md` `## Rules`) | A mean of at least the baseline at 3 runs (more reruns, and variance can fail a sound cut) |
