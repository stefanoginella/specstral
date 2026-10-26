# Specstral tests

HOW this repo tests Specstral: the free checks, the skill evals, and the manual check. `/phase-spec` plans the tests of a phase from this file; `/phase-build` runs them.

## Free checks: `npm run check`

Costs nothing. Runs before each commit. From Phase 5, CI also runs it.

| Check | What it proves |
|---|---|
| CLI unit tests (`node:test`) | Verbs, transitions, hash, ID allocation (with a parallel test), `check` rules, `status` output. Temp fixture projects and golden files. |
| Hook unit tests | Hooks read JSON on stdin and return the right decision. Bad input fails open. |
| Bundle current | The committed `plugin/bin/specstral` equals a fresh build. |
| `claude plugin validate ./plugin --strict` | Manifest and frontmatter are valid. |
| Always-on budget (`claude plugin details`) | The plugin adds almost no always-loaded context (commands are user-only). Fails over 1,000 tok. `details` also counts user-only skill descriptions, which a session does not load, so the real load is lower. |
| Prompt lint (script) | Plugin `.md` files: no uppercase emphasis words, no "double-check", "verify your work", "think carefully", or "step by step"; each skill has the outline sections and `disable-model-invocation: true`; each agent has Goal, Invariants, Return, Done when; each referenced file exists; plugin-file caps (spec §7.5). |

## Skill evals: `claude plugin eval`

Behavior tests of the skills on a sample project.

- Evals run locally only. CI runs only the free checks. The phase summary records the eval score and cost. Why: a skipped CI job looks green, and evals need a paid API key.
- Sample project: a small, generic, invented project, created by the case's scaffold script. One fixture serves most cases. Cases can scaffold it in a later state (example: a `defined` milestone) to test one command alone.
- Run from the repo root, with the plugin `bin/` on PATH: `PATH="$PWD/plugin/bin:$PATH" claude plugin eval . --tag smoke …`. Why: an eval run does not put the plugin `bin/` on PATH, and a case `env` takes only `EVAL_*` keys.
- Layout: cases live in `evals/` at the repo root (spec §8.3). Each case loads the plugin with `plugins: ["../../plugin"]`.
- Prompts: a case runs a command with `prompt: "/specstral:<command> …"`. `tool_used: Skill` does not see a slash prompt, so graders check the behavior (files, CLI calls), not the skill call.
- User answers: an eval run cannot ask the user. A case gives canned answers in `execution.append_system_prompt` (default). `history_file` resumes a recorded session, but in a new cwd, so the scaffold must rebuild the files first.
- Graders: prefer free graders: `regex` on file contents, `file_exists`, `tool_used`, `tool_order`. Turn a skill's "Done when" items into graders. Add negative graders for invariants (example: no `specstral set … defined --approve` before the user says yes; no hand edits of CLI-owned lines). Use `llm` graders only for short outputs with clear PASS and FAIL conditions.
- Models: pin full model IDs with `--model` and `--judge-model`. Why: results and costs must be comparable across runs, and an alias changes silently.
- Smoke suite (`--tag smoke`): judge-free graders, `--ablation none`, 1 run, threshold 0.8, `--no-publish`, `--max-cost-usd`. A phase that adds behavior to a skill adds smoke cases for it. Every phase that touches `plugin/` runs the whole smoke suite at the end.
- Full suite (`--tag full`): `llm` graders, 3 runs, threshold 0.8. Runs in Phase 9 and before each release.
- Cost: each build session asks the user for the cost cap before its first eval run.
- If `claude plugin eval` is unavailable, report it and stop and ask. The free checks still apply.
- `/skill-doctor` is a usage report after a release, not a test.

## Manual check

Evals cannot cover live interview quality or multi-session flows. At the end of a phase that changes a command, run that command by hand on a fresh sample project in a temp directory outside this repo, with the plugin installed from this repo's local marketplace (as a user installs it). Report what you saw in the phase summary.
