# Phase 1b brief

## Spike results
- Plugin paths: `${CLAUDE_PLUGIN_ROOT}` is replaced in `SKILL.md` text only; the shell variable is empty; references get no replacement → skills give the paths; lint enforces it (slice 2).
- `skills/<cmd>/agents/openai.yaml` passes `claude plugin validate --strict` → each skill ships it (spec §8.2).
- Eval sandbox: the agent cannot create `.git` (no `git init`), and a write to `.git/hooks/` is denied. Commits, `git switch -c`, and the CLI work in a repo the scaffold made → scaffolds run `git init -b main`; the manual check proves `git init` and the hook. Hook denied → manual action (spec §4.4, user decision).
- Graders: `regex` with `target: {source: file, path: .git/HEAD}` and `.git/logs/HEAD` (reflog: branch and commit subjects) work; `file_exists` globs see only files the agent created; `tool_used` `input_match` matches Bash commands, `max: 0` negates. No grader runs a command. Scaffolds run in the agent's cwd with the caller's PATH; runs need `--scaffold --allow-tools Bash Write Edit --trust-plugin`.

## Decisions
| Decision | Why | Rejected alternative |
|---|---|---|
| Skills list plugin files as `${CLAUDE_PLUGIN_ROOT}/…` in Read first; references name files as `<plugin root>/…` | spike | `$CLAUDE_PLUGIN_ROOT` in shell commands: empty |
| New templates: `config.yaml`, `agents-block.md`, `vision.md`, `constitution.md`, `architecture.md`, `testing.md`, `roadmap.md`, `glossary.md`; full `initiative-plan.md`, `milestone-spec.md`. First comment: `Cap: N chars (≈ M lines)`; section comments: purpose + one example; §7.1 row limits | spec §7.1, §7.5 | caps only in the CLI |
| `testing.md` template: §7.2 sections, `Test paths` as `- <glob>` (guidance, not a §7.4 contract). Comments offer eval-based AC checks for LLM features and property-based tests for pure logic | reminder; Phase 5 owns the parser | contract now: Phase 5 scope |
| Setup 1b: greenfield only. Code in the folder → stop: brownfield comes later. Writes no `sandbox` key; no branch protection; `default_rigor: lean` without a question; asks only `version_scheme`; `agents` = §7.8 start values; no `version_files` | seam rule; Phase 4 owns sandbox, brownfield, protection | `sandbox: none`: a choice the user never made |
| Hook install: copy `${CLAUDE_PLUGIN_ROOT}/templates/commit-msg` to `$(git rev-parse --git-path hooks)/commit-msg`, mode 755. A different existing hook or `core.hooksPath` → stop and ask (hook managers: Phase 4). Denied write → manual action (spec §4.4) | spec §4.4 | chaining now: Phase 4 |
| Plan 1b: only `feature` milestones, all `lean`; no explore, guard, or design proposals. Milestones created in build order (order = ID order). With an `active` initiative, plan updates it on its branch (adds or edits `planned` stubs) | phase scope; spec §4.11 routes new milestones "through plan" | refuse: no way to add a milestone |
| A `planned` stub keeps the template comments of the unfilled sections; define fills or removes each one | the stub is define's guide; no second template read | plan deletes them: define must re-read the template |
| Define 1b: `uat: no` always; human checks become `- M-###: <action>` rows in `roadmap.md` `## Manual actions` | phase invariant (seam) | `uat: yes`: no uat command yet |
| Define commits once, after `set --approve`. No yes → no commit; the draft stays for the next define | close: states before the commit (§4.3) | commit the draft: a planned commit per round |
| Plan and define never push | the draft PR body comes from build (Phase 1c reminder) | push the initiative branch at plan |
| Eval fixture: static files in `evals/_fixture/`, built by `sample.sh <state>`, called by each case's `scaffold.sh`. States: `repo` (empty repo on `main`), `setup` (+ setup files, 1 commit), `planned` (+ `I-001-bookmarks-cli` with `M-001-add-and-list` stub, on branch `i-001-bookmarks-cli`). Idea: a bookmarks CLI (add, list, tag; local JSON file) | one fixture (tests.md); invented | CLI calls in the scaffold: IDs vary |

## Slices
1. `feat(templates): write the project file templates`: the templates above. Files: `plugin/templates/*`, `test/templates.test.ts`. Proven by: tests: `check` passes on a filled `config.yaml`, the `roadmap.md` template, and `new I`/`new M` output; `agents-block.md` has both markers, ≤2,000 chars; prompt lint.
2. `build: keep the plugin root variable in skills`: lint error when a plugin file other than `skills/*/SKILL.md` has `${CLAUDE_PLUGIN_ROOT}`. Files: `scripts/lint-prompts.ts`, `test/lint-prompts.test.ts`. Proven by: pass and fail fixtures.
3. `feat(references): add start, close, and the writer matrix`: `start.md` (§4.3; version = `version` in `<plugin root>/.claude-plugin/plugin.json`), `close.md` (§4.3 Done when; commit format §6.2 with `Refs:` trailer), `writers.md` (§7.3 table). Files: `plugin/references/*`. Proven by: lint (start.md cap 3,000), review.
4. `test(evals): add the sample project fixture`: Files: `evals/_fixture/**`, `test/fixture.test.ts`. Proven by: fixture test.
5. `docs: record the eval scaffold limits`: `tests.md`: run-line flags, the sandbox limits, and the grader facts of the spikes. Proven by: review.
6. `feat(skills): add setup`: `plugin/skills/setup/SKILL.md`, `agents/openai.yaml`, `evals/setup-greenfield/`. Commit `chore: set up specstral` on `main`. Proven by: `npm run check`; the case (run it alone after the user gives the cost cap).
7. `feat(skills): add plan`: `plugin/skills/plan/…`, `evals/plan-first-initiative/`. Order: `new I`, `git switch -c i-###-<slug>`, files, one commit with `Refs: I-###`. Proven by: same.
8. `feat(skills): add define`: `plugin/skills/define/…`, `evals/define-approve/`, `evals/define-no-yes/`. Proven by: same.

## Test plan
- Unit tests: templates meet §7.4/§7.8; fixture states pass `check`, with Next `/specstral:setup`, `/specstral:plan`, `/specstral:define M-001`; lint rule.
- Smoke cases (`--tag smoke`, canned answers in `append_system_prompt`: "use these answers; do not ask"):
  - `setup-greenfield` (`repo`) → config has `default_branch: main`, `default_rigor: lean`, `version_scheme: semver`, no `sandbox:`; AGENTS.md block markers; CLAUDE.md `@AGENTS.md`; `.gitignore` `.specstral/.local/`; reflog `commit (initial): chore`; roadmap `- setup: .*commit-msg` (hook denied); Bash `specstral status` ≥1; `git push` 0.
  - `plan-first-initiative` (`setup`; canned slug `bookmarks-cli`) → `.git/HEAD` on `i-001-bookmarks-cli`; plan.md `status: active`, Summary filled, no `<!--`; `files` has `M-001-…/spec.md`, `vision.md`, `constitution.md`, `testing.md`; Bash `new I`, `new M` ≥1; `specstral set` 0; `git push` 0.
  - `define-approve` (`planned`; canned "approve: yes") → spec.md `status: defined`, `spec_hash: [0-9a-f]{64}`, `uat: no`, `- AC-01:` line, no `## Open questions`, no `<!--`; Bash `set M-001 defined --approve` exactly 1; reflog has a new commit subject.
  - `define-no-yes` (`planned`; canned "not yet") → `status: planned`, no `spec_hash`, `--approve` 0.
- Manual check: install from the local marketplace (`CLAUDE_CONFIG_DIR` in the scratchpad); in a new non-git scratch folder, `claude -p "/specstral:setup"`, then `claude -p --continue "<answer>"` per reply; then plan, define to approval. Check: `git init` on `main`, `.git/hooks/commit-msg` 755 or the manual-action row, `git log` subjects, `specstral check` clean, `specstral status` Next after each command, no hand edits.

## Done-when map
- Smoke evals pass the threshold → slices 6–8 cases; full smoke run at the end.
- Manual run setup → approved milestone, no hand edits → manual check.
- `npm run check`, phase review → every slice; review at the end.
- Reminder (testing.md offers eval AC checks and property-based tests) → slice 1.

## Risks
- The model asks instead of using canned answers → fix the case text; change the skill only when its wording causes it.
- A scaffold cannot call `evals/_fixture/sample.sh` → copy the fixture code into each `scaffold.sh`.
- git fails with an xcrun error in eval runs (macOS `/usr/bin/git` shim) → put another git first on PATH.
- A skill body passes 10,000 chars → move shared text to a reference file.
- Setup on the host also refuses the hook write in `-p` mode → the manual-action row is the expected result; report it.
