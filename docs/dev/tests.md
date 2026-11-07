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
| Prompt lint (script) | Plugin `.md` files: no uppercase emphasis words, no "double-check", "verify your work", "think carefully", or "step by step"; each skill has the outline sections and `disable-model-invocation: true`; each agent has Goal, Invariants, Return, Done when; each referenced file exists; plugin-file caps from the CLI caps table (spec §7.5); each skill has `agents/openai.yaml` with `policy.allow_implicit_invocation: false` (spec §8.2); the severity and confidence definitions of `references/review.md` and `agents/reviewer.md` are equal, and the severity definitions of `agents/verifier.md`. |

## Skill evals: `claude plugin eval`

Behavior tests of the skills on a sample project.

- Evals run locally only. CI runs only the free checks. The phase summary records the eval score and cost. Why: a skipped CI job looks green, and evals need a paid API key.
- Sample project: a small, generic, invented project (a bookmarks CLI), created by the case's scaffold script. One fixture serves most cases: `evals/_fixture/sample.sh <state>` builds it in the current folder from static files, so IDs are fixed. States: `repo`, `setup`, `planned`, `defined` (M-001 approved), `uat` (M-001 built, an open blocker, waiting for `uat`), `built` (M-001 accepted and done, I-001 ready to release), `released` (I-001 released as v0.1.0 on `main`; I-002 planned on `i-002-tags`), `quick-done` (Q-001 done on `q-001-empty-list`, ready to release). Side states: `brownfield` (bookmarks code at 1.4.0 with a husky hook manager, no `.specstral/`), `guard` (I-001 with M-001 `guard` approved and the M-002 stub), `defined-strict` (M-001 approved with `rigor: strict` and a `plan.md` of 2 tasks), `strict-review` (M-001 `strict` built, review and verify open; a planted High defect: AC-02 prints the wrong message, and its AC test checks only the exit code), `strict-review-clean` (the same, without the plant), `explored` (`setup` + R-001, the bookmarks explore, on `r-001-explore-bookmarks`; then a readme commit on `main`, so a `plan` must rebase), `design-planned` (`setup` + the bookmarks code on `main`; I-001, a local web page, on `i-001-bookmarks-cli` with the M-001 `look` design stub and the M-002 `web-list` feature stub; token file `web/tokens.css`), `design` (M-001 approved), `design-existing` (`design` with the mockups `docs/mockups/list.html` and `empty.html`, raw CSS values, named in the M-001 scope), `design-built` (M-001 built and `building`: the `calm` and `bold` directions, `web/tokens.css`, `design.md` with `## Directions`, the checklist closed). A later phase adds states to test one command alone.
- Run from the repo root, with the eval tools and the plugin `bin/` on PATH: `PATH="$PWD/scripts/eval-tools/bin:$PWD/plugin/bin:$PATH" claude plugin eval . --tag smoke --scaffold --allow-tools Bash Write Edit --trust-plugin …`. Why: an eval run does not put the plugin `bin/` on PATH, a case `env` takes only `EVAL_*` keys, scaffolds run only with `--scaffold`, and the skills need the gated tools. `--case` takes one glob; a second `--case` replaces the first.
- Git in eval runs: on macOS the sandbox finds only the `/usr/bin/git` shim, and the shim fails (xcrun cannot write its cache); a real `git` first on PATH is not seen. So each case also loads the dev-only plugin `scripts/eval-tools/` (`plugins: ["../../plugin", "../../scripts/eval-tools"]`), whose `bin/git` runs the first real git it finds.
- Git hooks do not run in eval runs (the harness disables them). No grader relies on the `commit-msg` hook; the manual check covers it.
- Sandbox limits: the agent cannot run `git init` or write to `.git/hooks/`. Commits, `git switch -c`, and the CLI work. So scaffolds create the repo, and a case that installs the hook expects the manual-action row instead. The manual check proves `git init` and the hook install.
- Scaffolds run in the agent's cwd, with the caller's PATH.
- Layout: cases live in `evals/` at the repo root (spec §8.3). Each case loads the plugin and the eval tools (above).
- Prompts: a case runs a command with `prompt: "/specstral:<command> …"`. `tool_used: Skill` does not see a slash prompt, so graders check the behavior (files, CLI calls), not the skill call.
- User answers: an eval run cannot ask the user. A case gives canned answers in `execution.append_system_prompt` (default). With a canned yes, the model can skip writing the gate question and act at once. So a "no" case proves the question's content when the content is a file (a draft), and the manual check proves that the gate waits. A question whose content is only chat text (the explore proposal) is skipped with a canned no too, also when the prompt asks to write each question; the manual check proves its content. `history_file` resumes a recorded session, but in a new cwd, so the scaffold must rebuild the files first.
- Graders: prefer free graders: `regex` on file contents, `file_exists`, `tool_used`, `tool_order`. Turn a skill's "Done when" items into graders. Add negative graders for invariants (example: no `specstral set … defined --approve` before the user says yes; no hand edits of CLI-owned lines). Use `llm` graders only for short outputs with clear PASS and FAIL conditions.
- Grader facts: no grader runs a command, so git state is read from files: `regex` with `target: {source: file, path: .git/HEAD}` (current branch) and `.git/logs/HEAD` (reflog: branch switches and commit subjects). `file_exists` globs see only files the agent created. `tool_used` with `input_match` matches Bash commands; `max: 0` makes it a negative grader.
- Models: pin full model IDs with `--model` and `--judge-model`. Why: results and costs must be comparable across runs, and an alias changes silently.
- Smoke suite (`--tag smoke`): judge-free graders, `--ablation none`, 1 run, threshold 0.8, `--no-publish`, `--max-cost-usd`. A phase that adds behavior to a skill adds smoke cases for it. Every phase that touches `plugin/` runs the whole smoke suite at the end.
- Full suite (`--tag full`): `llm` graders, 3 runs, threshold 0.8. Runs in Phase 10 and before each release.
- Cost: each build session asks the user for the cost cap before its first eval run.
- If `claude plugin eval` is unavailable, report it and stop and ask. The free checks still apply.
- `/skill-doctor` is a usage report after a release, not a test.

## Manual check

Evals cannot cover live interview quality or multi-session flows. At the end of a phase that changes a command, run that command by hand on a fresh sample project in a temp directory outside this repo, with the plugin installed from this repo's local marketplace (as a user installs it). Report what you saw in the phase summary.
