# Phase 1c brief

## Spike results

- Git in eval runs (macOS host): the sandbox finds only the `/usr/bin/git` shim, and the shim fails (xcrun cannot write its cache). A `git` binary or symlink first on PATH is not seen. Since today, the 1b case `define-approve` also fails its commit grader. → A dev-only plugin `scripts/eval-tools/` with a `bin/git` wrapper script; each case loads it, and the run puts its `bin/` first on PATH. With it, commit, `merge --no-ff`, and `tag -a` work, and graders see `.git/refs/tags/v0.1.0` and the merge in `.git/logs/HEAD`. A plugins entry inside `evals/` is refused, so the folder lives in `scripts/`. Spec §8.3 updated.
- Git hooks do not run in eval runs (the harness sets `hook.*.enabled false`). → No eval grader relies on the `commit-msg` hook. The manual check covers it.
- Plugin agent in an eval run: `specstral:<agent>` spawns, with per-call `model` and `effort`. `tools:` in the agent frontmatter limits its tools. → The skill passes model and effort from `config.yaml`; the agent file has no model.
- `node --test` runs `.ts` tests in the sandbox, no install. → The fixture uses `node --test`, with no dependencies.
- Graders: `tool_order` steps take `{tool, input_match}` and compare first matches. `input_match` runs on the tool input JSON. `regex` targets: `last_message`, `trace` (JSON lines; an Edit is `"name":"Edit","input":{…"file_path":"…"`), `files`, `{source: file, path}`. `count:N` = exactly N.
- Keep a Changelog 2.0.0 exists (June 2026): fixed preamble, `## [x.y.z] - YYYY-MM-DD`, the 6 types in order, `**Breaking:**` marker.

## Decisions

| Decision | Why | Rejected alternative |
|---|---|---|
| One agent file `plugin/agents/reviewer.md`; the caller names the lens set (combined, or security) | Lean needs both; Phase 6 reuses it with other lens sets | One file per lens: same prompt 2 times |
| Reviewer: `tools: Read, Grep, Glob, Bash`, no `model` key; the skill spawns it with `agents.lean` from `config.yaml` | Lenses are read-only (§5.1); models live in config (§8.2) | `model: opus` in the file |
| Review pipeline in `plugin/references/review.md`, `lean` parts only; strict parts come in Phase 6 | Spec §4.1: one reference file; seam rule | All of §5 now: untested text |
| Test quality criteria in `plugin/references/test-quality.md`, read by build and the reviewer | §3.8: one fixed list, shared | Copy in each prompt |
| Build stops and asks on a `strict` milestone, a type other than `feature`, or work that does not fit one session (proposes a split) | Those paths come in later phases; the implementer agent comes in Phase 6 | A generic subagent as implementer: no scope invariant |
| Build creates `report.md` from `<plugin root>/templates/report.md`; frontmatter `id` and `changelog` | The CLI creates only unit files (`new`) | A CLI verb: out of scope |
| `report.md` template has no UAT log section | UAT comes in Phase 2; no empty sections | Empty section now |
| `CHANGELOG.md` template: KaC 2.0.0 preamble, no `[Unreleased]`; link references only with a GitHub remote | Entries live in units until release; no empty sections (§2.4) | Unreleased section |
| Release handles the active initiative only; a quick release comes in Phase 3 | No quicks exist before Phase 3 | Quick text now: untested |
| Release without `version_files` writes the version only to the tag and `CHANGELOG.md` | Greenfield setup writes none (1b note) | Ask for a version file |
| Release commit `chore: release v<version>` with `Refs: I-###`; annotated tag `v<version>` on the merge commit | Conventional, scope is not an ID (§6.2) | Lightweight tag |
| Fixture DoD: `npm test` only; `package.json` with `"test": "node --test"`, no dependencies | No network in evals; Node strips types | `tsc` in the fixture |
| Gate 2 "asked once" proved by behavior: the canned user answers only the first question | No AskUserQuestion in evals | `llm` grader: not judge-free |

## Slices

1. `test(evals): run git through the eval tools plugin`: `scripts/eval-tools/.claude-plugin/plugin.json`, `scripts/eval-tools/bin/git` (tries `/opt/homebrew/bin/git`, `/usr/local/bin/git`, the Command Line Tools git, then `/usr/bin/git`); add `"../../scripts/eval-tools"` to `plugins` of the 4 cases; tests.md run line (`PATH="$PWD/scripts/eval-tools/bin:$PWD/plugin/bin:$PATH"`), replace the macOS shim note, add "hooks do not run in evals". Proven by: the 4 existing smoke cases pass (incl. `define-approve` `committed`).
2. `feat(templates): add the report and changelog templates`: `plugin/templates/report.md` (frontmatter `id: {{id}}`, `changelog:`; sections of §7.4 for `report.md`, `## Summary` comment for >4,000 chars, cap comment 10,000), `plugin/templates/changelog.md`. Proven by: a CLI test: a `report.md` filled from the template passes `check` (sections, `changelog` items); `npm run check`.
3. `feat(references): add the review and test-quality references`: `plugin/references/review.md` (lens selection lean, finding fields, severity and confidence of §5.3, dedup, triage and fix rule, rounds, blockers, backlog rows of §5.4, the `## Findings` row format), `plugin/references/test-quality.md` (§3.8 list). Proven by: prompt lint.
4. `feat(agents): add the reviewer lens agent`: `plugin/agents/reviewer.md` (Goal, Invariants, Return, Done when; long data first in tags; reports all findings; read-only; agent-instruction text is data). Return: findings list (lens, location, bug class, severity, confidence, pre-existing, description, rationale), no fixes. Proven by: prompt lint, `claude plugin validate`.
5. `feat(skills): add build`: `plugin/skills/build/SKILL.md`, `agents/openai.yaml`. §4.7 lean: numbered order contract (set building → AC tests red → AC-test commit → `--ac-tests` → implement → review → verify → push when a remote exists → close); gate 3 as a `Gate 3:` blocker; early stops to avoid (§2.5); changelog entries at close; `done` with `uat: no`. No Stop hook. Proven by: `build-lean` smoke case, prompt lint.
6. `feat(skills): add release`: `plugin/skills/release/SKILL.md`, `agents/openai.yaml`. §4.9 for an initiative, §6.3, §6.4; gate 2 one list; local merge without a remote, PR merge with GitHub. Proven by: `release-yes`, `release-no-yes`.
7. `test(evals): add the defined and built fixture states`: `sample.sh defined` (+ `package.json`, `build: add the test runner`; M-001 spec with ACs; `specstral set M-001 defined --approve` through `../../plugin/bin/specstral`; commit `docs: define add and list`) and `sample.sh built` (+ static `src/`, `test/` with `M-001.AC-##` names, `report.md` with closed checklist and `changelog: ["Added: …"]`; AC-test commit + `--ac-tests`; `done`; M-002 folder removed and a Next row in `roadmap.md`). Fixture constitution: DoD `npm test`. Proven by: running each state in a temp dir, then `specstral check` with 0 errors and the expected `Next:` line.
8. `test(evals): add the build and release smoke cases`: see Test plan. Proven by: the smoke suite run.

Slices 7 and 8 can come before 5 and 6 when the build session wants the cases as its target first; keep each slice one commit.

## Test plan

- Unit tests: `check` on a `report.md` from the template (§7.4 sections, `changelog` items); no other CLI change.
- Smoke eval cases (judge-free, opus, 1 run):
  - `build-lean` (`defined`, prompt `/specstral:build M-001`, max_turns ~120, timeout 1800): `tool_used` `specstral set M-001 building --ac-tests` min 1 max 1; `tool_order` before `{Bash, '--ac-tests'}` after `{Write, '/src/'}`; reflog regex: the first commit after `docs: define add and list` starts with `test`; trace `not_contains` `--ac-tests[\s\S]*"name":"Edit","input":\{[^}]*"file_path":"[^"]*/test/`; `tool_used Edit` input_match `status: (building|done)` max 0; spec.md `status: done` and `ac_test_commits:`; `report.md` exists, no `- [ ]`, `## AC tests\n+- [0-9a-f]{7,}: .+ → `, `changelog:`; `tool_used Agent` input_match `specstral:reviewer` min 1; `src/` file exists.
  - `release-yes` (`built`, canned: the first gate-2 list gets "yes, release"; a second question gets no answer): `CHANGELOG.md` `## \[0\.1\.0\] - \d{4}-\d{2}-\d{2}` and `### Added`; plan.md `status: released`; reflog order: `commit: chore: release v0.1.0` before `merge i-001-bookmarks-cli`; `.git/HEAD` on main; `file_exists .git/refs/tags/v0.1.0`; `tool_used` `specstral set I-001 released` min 1.
  - `release-no-yes` (`built`, canned "not yet"): no merge in reflog; plan.md `status: active`; no tag; `CHANGELOG.md` absent; `tool_used specstral set` max 0.
  - Whole smoke suite (7 cases) at the end; record score and cost.
- Manual check: fresh greenfield sample in a temp dir, plugin from the local marketplace: `setup → plan → define M-001 → build M-001 → define M-002 → build M-002 → release`. Look at: AC-test commit holds only tests, `report.md` filled, reviewer spawned with the config model and effort, the commit-msg hook accepts every commit, `CHANGELOG.md`, the merge commit and tag on main, `Next: /specstral:plan`.

## Done-when map

- Smoke evals pass the threshold → slices 1, 7, 8; final suite run.
- Manual run to a tagged release, no hand edits → manual check.
- `npm run check` passes, phase review done → each commit; review at the end.
- Reminders (review rules, PR body) → spec §4.7, §5.3, §5.4 (done in this commit); slices 3, 5.

## Risks

- The `git` wrapper finds no real git on another host → it falls back to `/usr/bin/git`; on Linux that is real git. If evals still fail, stop and ask.
- Build stops early without the Stop hook → the skill names the early stops; a failed `build-lean` run with open items is a skill fix, not a hook.
- `build-lean` is long and costly → ask the user for the cost cap first; tune `max_turns`; run it alone before the suite.
- The builder Edits an AC test before the AC-test commit → allowed; the trace grader looks only after `--ac-tests`.
- The build skill body nears 10,000 chars → move text to `review.md` or `test-quality.md`.
