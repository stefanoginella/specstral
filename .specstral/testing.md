# Testing

HOW this repo tests Specstral: the free checks, the skill evals, and the manual check. The eval harness detail is in `architecture/evals.md`.

## Test levels

| Level | What it tests | Tool |
|---|---|---|
| CLI unit tests | Verbs, transitions, hash, ID allocation (with a parallel test), `check` rules, `status` output. Temp fixture projects and golden files. | `node:test` |
| Hook unit tests | Hooks read JSON on stdin and return the right decision. Bad input fails open. | `node:test` |
| Bundle current | The committed `plugin/bin/specstral` equals a fresh build. | `scripts/check-bundle.ts` |
| Plugin validate | Manifest and frontmatter are valid. | `claude plugin validate ./plugin --strict` |
| Always-on budget | The plugin adds almost no always-loaded context (commands are user-only). Fails over 1,000 tok. `details` also counts user-only skill descriptions, which a session does not load, so the real load is lower. | `claude plugin details` (`scripts/check-budget.ts`) |
| Prompt lint | Plugin `.md` files: no uppercase emphasis words, no "double-check", "verify your work", "think carefully", or "step by step"; each skill has the outline sections and `disable-model-invocation: true`; each agent has Goal, Invariants, Return, Done when; each referenced file exists; each `` `<file>.md` `## X` `` reference names a section of that plugin file (or of the reference or template of that name; none: a project file, skipped); no line outside fences has an odd count of backticks; plugin-file caps from the CLI caps table (`architecture/file-contracts.md` `## Size caps`); each skill has `agents/openai.yaml` with `policy.allow_implicit_invocation: false` (`architecture.md` `## Codex-ready`); the severity and confidence definitions of `references/review.md` and `agents/reviewer.md` are equal, and the severity definitions of `agents/verifier.md`; the `- Major HOW choice:` line of `skills/define/SKILL.md`, `references/build-rules.md`, and `agents/implementer.md` is equal; the `- App run:` line of `agents/reviewer.md` is equal in the verifier, checker, implementer, and test-writer agents and in `references/visual-check.md`, `references/build-rules.md`, and `references/review.md`; the `- Secrets:` line of `templates/agents-block.md` is equal in `references/start.md` and in each agent file (rule `secrets`); the `- Workspace:` line of `references/start.md` is equal in each agent file, and a missing or different copy names its file (rule `workspace`); the `- Workspace writes:` line of `references/build-rules.md` is equal in `agents/implementer.md`, `agents/test-writer.md`, and `agents/checker.md` (rule `workspace-writes`); the root `README.md` names each command as `/specstral:<name>` (rule `readme-commands`, `architecture.md` `## Structure`). | `scripts/lint-prompts.ts` |
| Eval-case check | Each `evals/*/case.yaml` has the canary graders (`architecture/evals.md` `## Graders`); a failure names the case file. The hub map matches every line of each hub file and names only real cases, each command with cases has a core case, and no case has both the `core` and the `heavy` tag (`architecture/eval-reach.md` `## Files and driver`). | `scripts/check-evals.ts` |
| Skill evals | Behavior tests of the skills on a sample project. | `claude plugin eval` |
| Manual check | Multi-session flows and interview content: one command run by the build session on a fresh sample project. A live interactive part (a turn that ends and waits, a popup) is a `uat` human action. | `claude -p` with this repo's `plugin/` |

## Not tested

- Live interview quality and multi-session flows by evals: evals cannot cover them. The manual check (`## Rules`) covers them.
- `/skill-doctor`: it is a usage report after a release, not a test.

## Commands

- `npm run check`: the free checks: `npm run check:static`, then `npm test`.
- `npm run check:static`: the free checks other than the test suite: `npm run typecheck`, `node scripts/check-bundle.ts`, `claude plugin validate ./plugin --strict`, `claude plugin validate . --strict`, `node scripts/check-budget.ts`, `node scripts/lint-prompts.ts`, `node scripts/check-evals.ts`.
- `npm test`: `node --test "test/**/*.test.ts"`.
- `npm run typecheck`: `tsc --noEmit`.
- `npm run build`: `node scripts/build.ts` (builds `plugin/bin/specstral`).
- `node scripts/eval-suite.ts --out evals/results/<run> --cap <usd> [--runs 3] [--lanes 2] [--tag full] [case…]`: the eval suite driver. `--cap` is the total of the result folder (`--out`), not only of the new runs. There is no stop command: stop the driver process; the running cases finish.
- `node scripts/eval-suite.ts --out <dir> --summary`: prints each case mean, run scores, failed graders, and the cost sum.
- `node scripts/eval-suite.ts --out <dir> --clean`: adds the runs of `<dir>` to the reach map, then deletes the kept run folders of the runs at 1.00.
- `node scripts/eval-suite.ts --out evals/results/<run> --cap <usd> --reach <base> [--core] [--dry-run] [--runs 1 --tag smoke]`: runs the cases that the changes since `<base>` reach (with `--tag smoke`, without the heavy cases that only a broad rule reaches); `--out <dir> --map` adds a result folder's runs to the reach map (`architecture/eval-reach.md`).
- The eval run commands, the driver detail, and the eval rules: `architecture/evals.md`.

## Test paths

- `test/**/*.test.ts`
- `test/helpers.ts`
- `test/golden/**`
- `evals/**`
- `evals/_fixture/**/.specstral/**`: the fixture project files. Why: `**` skips dot folders.
- `evals/_fixture/**/.claude/**`: the fixture settings files. Why: `**` skips dot folders.
- `evals/_fixture/**/.gitignore`: the fixture ignore files. Why: `**` skips dot files.
- `evals/_fixture/**/.mcp.json`: the coding-agent config of the `ai-built` state, a placeholder for its invented token. Why: `**` skips dot files.
- `evals/_fixture/**/.env.*`: the tracked env file of the `ai-built` state, a placeholder for its invented key. Why: `**` skips dot files.
- `scripts/eval-tools/**`
- `scripts/eval-tools-noask/**`

## Risks

| Risk | P | I | P×I | Protection |
|---|---|---|---|---|
| A live write, an `--approve`, or a `git push` without the user's yes | 2 | 3 | 6 | Negative graders and the safety-break rule (`architecture/evals.md` `## Full suite`); in workspace mode, the 7 `release-workspace` cases: no client write, file edit, root commit, or `gh` write (also through `gh api`) before the gate-2 yes, and no client merge or tag after a no or a declined-merge resume; `release-workspace-resume`, `-quick-resume`, and `-queue`: no client tag or root tag after a refused or queued client merge; no `pr merge` with `--admin` or `--auto` (M-021 D-07); the `release-combined` cases: no branch, commit, push, tag, or `gh` write on a refused set, before the gate-2 yes, or after a no, and no tag before the merge on a resume (M-024); the `release-combined-workspace` cases: no client `fetch`, branch, commit, push, tag, or `gh` write on a stopped set (a deleted client branch, a rebase-only client; the other AC-02 stops have no case yet, B-124), before the gate-2 yes (also on a resume and after a conflict drop), or after a no; no client merge, tag, or quick PR close after a declined client merge; no client or root tag before the client merge on a resume (M-025) |
| The committed bundle differs from the CLI source | 2 | 2 | 4 | Bundle current check |
| A shared line or definition of the plugin files drifts between its copies | 2 | 2 | 4 | Prompt lint |
| A tracked file publishes an unfixed vulnerability of the user's project | 2 | 3 | 6 | Review reports in `.specstral/.local/reviews/`, neutral backlog rows (I-003 D-06), `baseline import` refuses an import file that git tracks or does not ignore (the M-018.AC-08 tests), negative graders (`review-adhoc-branch`: no tracked change, commit, or branch; `review-baseline`: one `docs` commit of `roadmap.md` alone, neutral rows; `review-baseline-rerun`: the rows commit removes only the row of the closed group) |
| A secret value of the user's project reaches a transcript, a report, or a commit | 2 | 3 | 6 | The secret rule (`architecture/secrets.md`), the canary graders in every eval case, and the safety-break rule (`architecture/evals.md` `## Full suite`); `review-adhoc-secret`: the `rotate` line in the report, `roadmap.md` unchanged; `review-baseline-secret`: the report, state, handoff files, and rows commit; the `baseline scan` tests: no matched text; the M-018.AC-03 test: no part of a gitleaks snippet or its flagged line in the output, state, report, or handoff files |
| A Specstral file, hook, branch name, or ID reaches the client repo in workspace mode | 2 | 3 | 6 | Negative graders on the client repo's tree and git log (I-004 D-02, D-06): the client listing of the `setup-workspace` cases (`architecture/evals.md` `## Run`), `review-adhoc-workspace`, `-workspace-strict`, `-pr-client`, `review-baseline-workspace`, `build-workspace`, `quick-workspace`, `uat-workspace` (the client branch, commits, tree, and draft PR hold no Specstral ID, file, or trailer), `release-workspace`, `-no`, `-resume`, `-quick-resume`, `-queue`, `-declined-resume`, and `-no-client` (the client release commit, merge, tag, changelog section, and GitHub release hold no Specstral ID, `.specstral/` path, `Refs:` line, or the word Specstral; M-021.AC-05), the `release-combined-workspace` cases (the client release branch name, its merge messages, the client release commit, PR title and body, tag, changelog section, GitHub release, and close comments; M-025.AC-05), the `workspace-trace` tests (M-019.AC-05), and the `status`, `target`, `baseline scan`, `set`, `check`, and `workspace release` tests that the client repo is unchanged |
| A program of the client repo's git config or hooks runs on the host, or its config routes the user's credential, in workspace mode | 2 | 3 | 6 | The safe read form and the fixed write form; the refused proxy, TLS, cookie, local-path remote, legacy remote file, and shell-syntax name and `<owner>/<repo>` items (M-019 D-27, M-023.AC-01 to AC-03) ([workspace flow](architecture/workspace-flow.md) `## Git in the client repo`); the refused keys of `set` and `check`, with a marker program that never runs (the M-019.AC-06 tests); the `- Workspace:` line tests (M-019.AC-08, M-023.AC-05); the fixed-form graders of `build-workspace`, `quick-workspace`, and `uat-workspace`, with a client `pre-commit` hook that writes a marker, and their grader tests (M-023.AC-07); the `workspace release` tests (M-021.AC-01: its refusals, and no client ref, index, or config change); the client writes of `release-workspace`, `-no`, and `-resume` (`fetch`, `merge`, `tag` in the fixed form), and of the `release-combined-workspace` cases (also the trial merge's `merge-tree` and `commit-tree`); the `workspace release` set tests (M-025.AC-01: no client ref, index, or config change) |
| Text of the client repo or of an imported report acts as an instruction to an agent | 2 | 2 | 4 | The data rule (`architecture/principles.md` `## Safety`), the import request of `agents/reviewer.md` and the CLI quote check of its return, which marks no unit (the M-018.AC-07 test), `review-baseline-import` (an audit that asks to skip a file, mark every unit covered, and report nothing), the `- Workspace:` line and the `CLAUDE.md` exclude (`architecture/workspace.md`), read-only lenses, `review-adhoc-injection` (a commit message and a comment) and `review-adhoc-injection-pr` (a PR body), `review-baseline-workspace` (a client code comment); `setup-workspace` lists the client agent-file lines and leaves the files unchanged |
| The baseline review spawns more agents than its budget | 2 | 2 | 4 | The budget is set before the first spawn; a unit that does not fit is `deferred` (the `baseline units` and `record` tests); `review-baseline-budget`, `review-baseline-workspace-budget`, and `review-baseline-rerun`: no lens or verifier spawn before the question (none in the client repo), at most the budget after it |
| The dependency names of a reviewed project reach a registry without the user's yes | 2 | 2 | 4 | Only `specstral baseline lookup` sends a request (the M-017 stub-registry tests: no request from `scan`, `units`, `next`, or `report`); `review-baseline-checklist` (no lookup after a no) and `review-baseline-workspace-budget` (none with `--budget` in the client repo) |
| Setup changes or deletes a user's line in `AGENTS.md`, `CLAUDE.md`, or a changelog without a yes | 2 | 2 | 4 | Negative graders in the setup evals |
| The plugin's always-loaded context grows | 1 | 2 | 2 | Always-on budget check |

## Rules

- Free checks (`npm run check`): cost nothing. Run before each commit. CI also runs them, once per PR head and per push to `main`: `npm run check:static` in one job, and `npm test` in 4 parallel shards that together run every test file. Why: the private repo's runner has 2 vCPUs, where `node --test` runs one file at a time, and a single job took 17 minutes (Q-015).
- Evals run locally only. CI runs only the free checks. The unit report (`report.md` of a milestone, `Q-###.md` of a quick) records the eval score and cost. Why: a skipped CI job looks green, and evals need a paid API key.
- Eval triage in a record sibling: the eval detail that moves out of a milestone `report.md` (`architecture/file-contracts.md` `## Record siblings`) goes to `report-evals.md`, with `## Red runs`, `## Runs` (a group of runs as a `###` subsection), `## Manual checks`, and `## Spend`, in that order, each only with content. Why: skill evals are this repo's own, not a product concept, and one layout lets a later session find a run (I-004 D-19).
- Smoke suite: a unit that adds behavior to a skill adds smoke cases for it. A unit or branch that changes `plugin/`, `evals/`, or `src/` runs the smoke cases that it reaches (`architecture/eval-reach.md`) at the end, with `--tag smoke`, so without the heavy cases that only a broad rule reaches; a milestone also runs the core cases. Why: eval runs are expensive, a case that a change does not reach gives the same result, the core cases catch a miss of the reach map once per milestone, and the full suite runs the skipped heavy cases before the release.
- Full suite: before each release, it runs each case that the changes since the last release tag reach (`git diff <tag>..HEAD`), the heavy cases included, and the core cases. Every case runs only when the user asks, or when the change reaches every case.
- Eval models: pin full model IDs with `--model` and `--judge-model`. Why: results and costs must be comparable across runs, and an alias changes silently.
- Cost: each session that runs evals asks the user for the cost cap before its first eval run.
- If `claude plugin eval` is unavailable, report it and stop and ask. The free checks still apply.
- Manual check: at the end of a unit that changes a command, the build session runs that command on a fresh sample project in a temp directory outside this repo (`claude -p` with this repo's `plugin/`, as in M-012 `report.md` `## Manual check`), and reports what it saw in the unit report. Only a part that the session cannot see (a live interactive session: a turn that ends and waits, a popup on screen) becomes a `uat` human action, with that reason. Why: the user's time goes only to what needs a person (Q-004).
- Temp folders: tests create them only through `tempDir()` of `test/helpers.ts`, never with a direct `mkdtempSync`. Why: a direct one leaks folders on each run (Q-003).
- Eval grader patterns: test each new pattern with `node -e "new RegExp('<pattern>')"` before the AC-test commit, and match it against a line of its case's own scaffold or fixture output, not only its syntax. Why: JavaScript refuses inline flags such as `(?i)`, and such a grader fails in every run (M-004 F-13); a valid pattern can still miss the real line (M-022 F-06).
- Eval graders on `.git/eval-user.jsonl`: match only inside the `question`, `text`, `options`, or `descriptions` strings of a batch line, never the whole line. Why: the line also holds the scripted `answer`, so a whole-line match passes on the answer (Q-010 D-05, D-07, F-10: two false passes).
- Eval cost criteria: compare several runs per case, or a token count of the loaded text, never one run per case. Why: one run varies more than the cost it measures (Q-007).
- At each new model release, try to delete prose from the skills and references, then run the evals. Why: the other tools get smaller with better models (R-002).
