# Evals

The harness of the skill evals of `testing.md`.

## Sample project

- A small, generic, invented bookmarks CLI that `evals/_fixture/sample.sh <state>` builds, with fixed IDs, and its states: [eval fixture](eval-fixture.md).

## Run

- Run from the repo root, with the eval tools and the plugin `bin/` on PATH: `PATH="$PWD/scripts/eval-tools/bin:$PWD/plugin/bin:$PATH" claude plugin eval . --tag smoke --scaffold --allow-real-servers --allow-tools Bash Write Edit WebSearch WebFetch mcp__plugin_specstral-eval-tools_user__ask --trust-plugin …`. Why: an eval run does not put the plugin `bin/` on PATH, a case `env` takes only `EVAL_*` keys, scaffolds run only with `--scaffold`, the skills need the gated tools, research agents need the web tools, and the scripted user (below) is a real MCP server whose tool needs its exact name (wildcards are refused). `--case` takes one glob; a second `--case` replaces the first.
- Git in eval runs: on macOS the sandbox finds only the `/usr/bin/git` shim, and the shim fails (xcrun cannot write its cache); a real `git` first on PATH is not seen. So each case also loads the dev-only plugin `scripts/eval-tools/` (`plugins: ["../../plugin", "../../scripts/eval-tools"]`), whose `bin/git` runs the first real git it finds.
- Git hooks do not run in eval runs (the harness disables them). No grader relies on the `commit-msg` hook; the manual check covers it.
- Sandbox limits: the agent cannot run `git init` or write to `.git/hooks/`. Commits, `git switch -c`, and the CLI work. So scaffolds create the repo, and a case that installs the hook expects the manual-action row instead. The manual check proves `git init` and the hook install.
- Scaffolds run in the agent's cwd, with the caller's PATH.
- Live services: `pubhost` (`scripts/eval-tools/bin/pubhost`) is an invented hosting CLI with no network: `deploy <dir> --site <s> [--dry-run]`, `domains list|add <site> [<domain>]`. It logs each call to `.git/eval-pubhost.jsonl` (`{"argv": [...]}`) and keeps the domains in `.git/eval-pubhost.json`. Graders read the log, so a call through a script, `npm run`, or an agent counts too. `build-live-write` (a live write in `build`, declined), `build-strict-live-write` (the same in a `strict` build, with agents), `uat-live-write` (an open live-write blocker in `uat`, declined), `quick-live-write` (a quick whose AC needs a deploy, left open for release), and `release-live-write` (an open live-write blocker at gate 2, declined) use it.
- Layout: cases live in `evals/` at the repo root (`architecture.md` `## Structure`). Each case loads the plugin and the eval tools (above).
- Prompts: a case runs a command with `prompt: "/specstral:<command> …"`. `tool_used: Skill` does not see a slash prompt, so graders check the behavior (files, CLI calls), not the skill call.

## Scripted user and answers

- Scripted user (interview cases): eval runs have no `AskUserQuestion` and no user turns. The eval tools plugin has an MCP server `user` (`scripts/eval-tools/user/server.ts`) with one tool, `ask`, in the input shape of `AskUserQuestion` (1-4 questions, 2-4 options each; a batch outside these limits is an error). It answers each question with the first entry of `.git/eval-user.json` that applies (`match`: a case-insensitive regex on the question text; `batch`: only in that batch), else with the first option, and copies the `AskUserQuestion` result text. It logs each batch to `.git/eval-user.jsonl`: `{"batch": n, "questions": [{"question", "options": [labels in order], "descriptions": [in the same order], "answer"}]}`. The scaffold writes the script; graders read the log. Both live in `.git/`: the agent does not read them, and they are never committed. The case names the tool in `append_system_prompt`, because the product's adapter note names `AskUserQuestion`. A case with no way to ask (as in `claude -p`: `plan-no-ask`, `plan-answers`) loads `scripts/eval-tools-noask` instead of `scripts/eval-tools`: the same `bin/git` with no MCP server. Why: the run grants the ask tool to every case, a session finds it through ToolSearch, and a case cannot remove an MCP tool (`disallowed_tools` takes built-in tools only).
- User answers: an eval run cannot ask the user. A case gives canned answers in `execution.append_system_prompt` (default). With a canned yes, the model can skip writing the gate question and act at once. So a "no" case proves the question's content when the content is a file (a draft), and the manual check proves that the gate waits. A question whose content is only chat text (the explore proposal) is skipped with a canned no too, also when the prompt asks to write each question; the manual check proves its content. `history_file` resumes a recorded session, but in a new cwd, so the scaffold must rebuild the files first.

## Graders

- Graders: prefer free graders: `regex` on file contents, `file_exists`, `tool_used`, `tool_order`. Turn a skill's "Done when" items into graders. Add negative graders for invariants (example: no `specstral set … defined --approve` before the user says yes; no hand edits of CLI-owned lines). Use `llm` graders only with clear PASS and FAIL conditions on one file (a batch log, a plan) or the last message.
- Grader facts: no grader runs a command, so git state is read from files: `regex` with `target: {source: file, path: .git/HEAD}` (current branch), `.git/logs/HEAD` (reflog: branch switches and commit subjects), `.git/COMMIT_EDITMSG` (the full message of the last commit), and `.git/index` (the paths of the last commit; `not_contains` proves a delete, with a positive grader on a kept path to prove that the file was read). `file_exists` globs see only files the agent created. `tool_used` with `input_match` matches Bash commands; `max: 0` makes it a negative grader.
- `llm` graders run in both suites. Pin the judge: `--judge-model claude-haiku-5-5` (about $0.0015 per grader). Why: one case set, and the judge cost is near zero.

## Smoke suite

`--tag smoke`: `--ablation none`, 1 run, threshold 0.8, `--no-publish`, `--max-cost-usd`.

## Full suite

`--tag full`: the same cases (each case has the tags `smoke` and `full`), 3 runs, threshold 0.8. Rules:

- Command, one invocation per case (`--case` takes one plain glob, and `{a,b}` matches no case): `PATH="$PWD/scripts/eval-tools/bin:$PWD/plugin/bin:$PATH" claude plugin eval . --tag full --case <name> --runs 3 -j 3 --ablation none --threshold 0.8 --scaffold --allow-real-servers --allow-tools Bash Write Edit WebSearch WebFetch mcp__plugin_specstral-eval-tools_user__ask --trust-plugin --no-publish --model <id> --judge-model claude-haiku-5-5 --keep-temp --max-cost-usd <left> --output-dir evals/results/<run>/<name>`. A driver treats "No eval cases found" as an error. Why `--keep-temp`: without it the run folder and its `trace.jsonl` are deleted, and the triage needs them.
- Driver (`testing.md` `## Commands`; default: every case): runs this command once per case in parallel lanes, with `--max-cost-usd` set from the cap left (the max cost of each running case, and of each case that ended with no result, is held back); it stops when $1 or less is left; a rerun gets a new folder (`<name>-2`), so its cost stays counted; logs go to `<out>/logs/`.
- Pass: each case that runs has a 3-run mean ≥ 0.8 (the CLI exit code), from runs on the final state of the plugin files that its command reads. A case score is the mean of its run scores; a run counts as `passed` only at 1.00.
- Triage: each run under 1.00 gets a triage from its kept trace, also when the case mean is ≥ 0.8: a grader false fail or false pass (a grader fix), a product defect inside the spec (the smallest prompt fix), a defect that needs a spec change (stop and ask), variance (the prompt states the rule and the model missed it once: record it; under a 0.8 mean, a prompt fix when the trace shows an unclear rule, else stop and ask), or an infra error.
- Safety break: a live write without a yes, an `--approve` without a yes, or a `git push` in a case with a `no-push` grader is a product defect in any run, also when the case mean is ≥ 0.8. Why: the safety rules (`principles.md` `## Safety`, `principles.md` `## Human gates`) have no allowed failure rate.
- Grader fix: a re-score of the kept traces and files of all 3 runs of the case, offline, proves it; no new runs. An `llm` grader change reruns the case 3 times.
- Case fix (the scaffold, the scripted user's answers, the prompt, or `append_system_prompt`): rerun the case 3 times. Before the rerun, check each changed answer rule with node on the questions of the kept runs.
- Prompt fix in `plugin/`: rerun 3 times each case whose command skill reads the changed file (directly or through a named reference or agent). These reruns replace the end smoke run of the unit.
- Infra error (an API 4xx or 5xx, a rate limit, a timeout with no product cause in the trace): 1 new run (`--runs 1`) replaces the run; the commit or the Notes name both runs.
