---
id: M-040
title: audit agents
type: feature
rigor: lean
uat: no
status: building
spec_hash: 106b03efb7ee216033047ff46eebefd3a28705c0d633ae4f82aa49d939a195a9
ac_test_commits:
  - c53aaffc2ecf436d779ca25e03d85f08f3864b06 106b03efb7ee
---

## Goal

The 7 agent files are the prompt text that each spawned agent reads, and the guiding comments of the templates are the text that a session reads when it fills a project file. On 2026-12-20, by `node scripts/check-budget.ts` at 1702287, the agent files are `checker` 3,245, `explorer` 2,554, `implementer` 4,185, `researcher` 1,794, `reviewer` 8,105, `test-writer` 3,725, and `verifier` 4,613 tokens, and 17 templates hold 91 guiding comments. Much of it was written for earlier models: `## Done when` lines that restate an invariant, verify lines that an Opus reader does not need, and "never" lines without their scope (`architecture/prompt-rules.md` `Readers`, I-008 D-06, R-010). This milestone audits each agent file by its reader, the model and effort of its role in the default `config.yaml` (`opus medium` for `lean` and `strict`, `opus high` for `strict_deep`, `sonnet medium` for `mechanical`), and each template comment by the session that fills the file, and cuts what that reader does not need. A cut is evidence-led (I-008 D-02): no eval case may end worse than its M-034 baseline. It serves the user of every command, through agents that load less text and keep their rules sharper, and the maintainers, who edit shorter prompts (B-236). It also finds why `review-env-file` missed its `rotate` rows in 2 of 4 M-039 runs (B-275).

## Scope

- Each of the 7 agent files of `plugin/agents/`, judged by the default model and effort of its role (B-236, I-008 D-06), by M-039's method (D-02); the scope, stop, and real-check lines stay in the `mechanical` agents (`researcher`, `explorer`) and in `implementer` (`prompt-rules.md` `Readers` and `Agents`).
- The 91 guiding comments of the 17 templates of `plugin/templates/`, trimmed to their contract (D-03); the `specstral:` block markers of `agents-block.md` are contracts and stay.
- The caps of `node scripts/check-budget.ts`: each agent cap, and the `plan` command cap (its load counts `templates/architecture.md`), follow the new sizes (M-034 D-02).
- A cut list in the milestone record: each rule or comment sentence cut since the base commit 1702287, with its file, its category, and its reason (D-02, M-039 D-08).
- B-275, taken (D-01): `review-env-file` wrote no `rotate` rows for the two variables of the tracked `.env.local` in 2 of 4 M-039 runs (`evals/results/m039` r1, `m039-env` r3; mean 0.94 at 3 runs, 1.00 at 3 runs in M-035), with no `rotate` or secret rule changed since 2185ecd. Read the trace of a failed run, name the cause, and fix it when it lies in a file this milestone audits.
- A spec line of `.specstral/architecture/` that points to a plugin section whose rule a cut changes: the spec line changes first, in the same branch (`AGENTS.md` `## Product`).

## Out of scope

- The skill bodies and references: M-039 audited them. A B-275 cause in one of them becomes a `## Backlog` row (AC-06).
- The `#` comments of `templates/config.yaml`: they are the user's record of the setup choices, not guiding comments.
- The model roles (B-059, B-242): a later initiative.
- The unit size caps: M-041.
- The heavy eval cases: the full suite before the release runs them (I-008 D-04).

## Acceptance criteria

- AC-01: `node scripts/check-budget.ts` prints, for each of the 7 agent files, a size below its size at commit 1702287 (`checker` 3,245, `explorer` 2,554, `implementer` 4,185, `researcher` 1,794, `reviewer` 8,105, `test-writer` 3,725, `verifier` 4,613 tokens), each agent cap equals its new size rounded up to the next 100 tokens, and the `plan` cap equals its new load rounded up the same way, when it runs on the plugin of this milestone.
- AC-02: Each rule of an agent file at commit 1702287 is still in its agent file (a lint-equal line in each file that the lint names), changed only in its pointers or by the scope and reason that AC-04 adds, or is named in the record's cut list with its file, its category, and its reason; a cut rule that cites a record (a unit, finding, backlog, research, or eval case ID) names as its reason the CLI check or lint rule that now enforces it, when the plugin is compared with that commit.
- AC-03: Each agent file still holds, word for word except its pointers, its section headings, its `## Return` format, each lint-equal line, each confirmation rule (a push, a live write, an AC-test edit, a `specstral set`, `--no-verify`), each named stop and stop to avoid, and, in `researcher`, `explorer`, and `implementer`, the scope, stop, and real-check lines, when compared with commit 1702287.
- AC-04: Each line of an agent file or a template comment that holds "never" names its scope and its reason in the same line or in that item's Why, except a line that AC-03 keeps word for word, when the plugin files are read.
- AC-05: Each guiding comment of a template at commit 1702287 still holds what its section is for, its example, its row limit, and (a file-top comment) the size cap, and each other sentence of it is still there or is named in the cut list with the skill or `specstral check` rule that holds it; the `specstral:` markers of `agents-block.md` are unchanged, when the templates are compared with that commit.
- AC-06: The record names the cause of the missing `rotate` rows of `review-env-file`, seen in the trace of a failed run (an M-039 trace, or a new run's when those hold too little), and the file where it lies; when that file is an agent file or a template, the fix is on this branch and each of 3 runs of the case writes both `rotate` rows, else a `## Backlog` row names the cause and its file, when the record is read at the end of the build.
- AC-07: Each smoke case that the change reaches and each core case scores at least its M-034 baseline score (`evals/results/m034-baseline`) at one run, or a mean of at least that score minus 0.10 at 3 runs, when they run at the end of the build on the plugin of this milestone (D-05).
- AC-08: The record holds, for one `claude -p` run of `define` and one of `plan` (a rerun with the answers of its first batch) on a fresh sample project with the plugin of this milestone, whether the written `spec.md` and initiative `plan.md` keep the sections of their templates and leave no template comment in a section that the session filled, when the record is read (D-04).

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Take B-275 (due M-040): read the trace of a failed `review-env-file` run, name the cause, fix it in this branch when it lies in an agent file or a template, else write a backlog row | The user's choice in batch 1: the milestone is the point that the row waited for (`roadmap-match.md`) | Keep the row as it is; reject it |
| D-02 | M-039's method: cut whole rules by the `prompt-rules.md` `Readers` categories; a record-cited line stays unless the CLI or the lint enforces it; no rewording; no lint-equal line changes; a cut list in the record in the M-039 D-08 form (paths `agents/<name>.md` and `templates/<name>`); each "never" line gets its scope and reason; each agent file ends below its base size, and its cap follows | The user's choice in batch 1: M-039 traced each cut with it, and its tests can be reused | M-039's method plus the 6 non-safety lint-equal lines (most cite a record, so they would stay); M-039's method plus tighter wording of kept lines (no test proves nothing was lost, B-102) |
| D-03 | A template comment keeps its contract (`architecture/project-files.md`: what the section is for, a short example, its row limit, the cap in the file-top comment); a rule that the skill that fills the file or `specstral check` holds leaves it | The user's choice in batch 1: the comment form is a contract of `project-files.md` | Remove the guiding comments and change `project-files.md` (a file read without its skill loses its guide); wording only |
| D-04 | The manual check runs `define` and `plan` once each with `claude -p` on a fresh sample project, and records whether the written files keep their template sections with no comment left in a filled section | The user's choice in batch 1: the comments steer what these commands write, and evals cannot judge it (`testing.md` `## Not tested`) | None (the evals reach each changed file); also one `build` run of a `lean` milestone (about $5–10 more) |
| D-05 | The end-of-build eval run: the smoke cases that the change reaches plus the core cases, 1 run, 3 runs for a case below its M-034 baseline; a case passes at its baseline at 1 run, or at a mean of at least the baseline minus 0.10 at 3 runs; about 150–210 cases, about $150–250, under the cap the user gives at the build start | Stated in batch 1, not asked: `testing.md` `## Rules` (smoke and core cases), M-039 D-03 and D-07 | Every case, heavy ones included (more cost; the full suite before the release runs them) |
