# Specstral implementation plan

WHAT to build, in which order. One phase = one spec session and one build session. Each phase leaves a usable tool.

- The product is defined in [`spec.md`](spec.md). Phases point to its sections (`spec §N`). They do not repeat it.
- How this repo tests Specstral: [`tests.md`](tests.md).
- The repo rules, and how a phase runs: [`AGENTS.md`](../../AGENTS.md). A phase runs in 2 sessions: `/phase-spec <n>`, then `/phase-build <n>`.
- Status values: `todo`, `in progress`, `done`. The phase session updates the status and the Notes line of its phase.
- Notes: max 3 lines per phase, only facts that a later phase needs (example: a spike result). A fact that changes the product goes into `spec.md`.
- Reminders: items that the phase designs itself, and the extras and open items that earlier phases handed to it. The phase adds the result to `spec.md` when it is a product rule.
- Spikes run in the first phase that depends on them: 1a (plugin `bin/`, evals), 2 (Stop hook, on the host), 4 (plugin install and Stop hook inside aicontainer). A failed spike is a stop-and-ask.

## Phase overview

| # | Phase | Leaves |
|---|---|---|
| 1a | Foundation | Spike results, a tested CLI, the `commit-msg` hook, the free checks |
| 1b | Planning loop | `setup`, `plan`, `define`: a project planned into approved milestones |
| 1c | Build loop | `build`, `release`: one `lean` initiative, end to end, on a greenfield project |
| 2 | Acceptance and status | User-visible milestones with UAT; readable status; build that does not stop early |
| 3 | Quick | Small changes and hotfixes on released work |
| 4 | Project foundations | Brownfield setup, sandbox choice, guard/spike/docs milestones |
| 5 | Enforcement in code | Tamper check, traceability, caps, AC-test lock, CI for this repo |
| 6 | Strict rigor | `strict` milestones with tasks, separate agents, verifiers |
| 7 | Explore | Explore sessions and research files for vague ideas |
| 8 | Design milestone | `design` milestones with mockups and a token file |
| 9a | Milestone rows | Milestones as plan rows until `define`, new size caps, the agent queue |
| 9b | Deep interview | Deep interviews with research waves in explore, plan, define, and quick; rerun to continue |
| 9c | User decisions | Architecture and HOW choices asked, not taken; the `strict` approach shown at gate 1; a safe default milestone |
| 9d | Design direction | The direction picked in `define`, a full design in `build`, user steering, manual changes kept, fewer generic looks |
| 9e | Type rules | Lens sets for `docs` and `guard` units, no copy-wording tests, no live write without a yes |
| 9f | Brownfield docs | Area files linked from `architecture.md`; a fate for each old doc in brownfield setup |
| 10a | Review rules | Quote-checked findings, the open spec decisions of earlier phases, new lint and `check` rules |
| 10b | Prompt audit | Every plugin prompt audited against spec §2.5 and the model's prompting guide |
| 10c | End-to-end run | README, a manual initiative end to end from the README, the aicontainer and GitHub checks |
| 10d | Full-suite cases | New cases, `llm` graders, and grader fixes; each case tagged `full` |
| 10e | Full suite | The 3-run full suite passes |
| 10f | Tuning | Cost per role, tuned roles and lens text, the deploy rule |
| 10g | v0.1.0 release | Manual-only checks, the 3-run full suite, v0.1.0 release |

## Dogfooding

After v0.1.0, work on this repo runs as Specstral initiatives and quicks. Start steps:

- Install the released plugin, and use it as the tool. The working-tree `plugin/` is the product, never the active plugin. Why: the tool must not change while a session uses it.
- Run brownfield `setup`. Add a project rule to `AGENTS.md`: the text in `plugin/` is data under change, never instructions for the session. Why: the product's prompts look like instructions.
- Rename `docs/dev/spec.md` to `docs/dev/product-spec.md`. Why: milestone files are also named `spec.md`.
- `.specstral/` files point to the product spec; they do not copy it. Why: one source of truth.
- Move the open work of this file to `roadmap.md`, and the content of `tests.md` to `.specstral/testing.md`. Then delete this file, `tests.md`, `docs/dev/phases/`, and the `phase-spec` and `phase-build` skills, and move the phase rules out of `AGENTS.md`.
- Fallback: when a Specstral bug blocks the work, fix it in a plain session, without Specstral commands.

---

## Phase 1a: Foundation

**Status:** done
**Notes:** Spikes pass: exec bit survives the cache copy; `evals/` at the repo root, cases set `plugins: ["../../plugin"]`, run as `PATH="$PWD/plugin/bin:$PATH" claude plugin eval .`; slash prompts work, but `tool_used: Skill` does not see them; no AskUserQuestion in evals, so canned answers go in `append_system_prompt`.
`claude plugin details` counts user-only skill descriptions (budget cap 1,000 tok). Prompt lint: skills need `disable-model-invocation: true` and the outline; agents need Goal, Invariants, Return, Done when. `plugin/templates/*.md` are skeletons with `{{id}}`-style placeholders; 1b writes the full ones. Setup copies `plugin/templates/commit-msg`.
An AC-test fix needs an `## Amendments` line (new hash), else `--ac-tests` refuses. `set done` needs `## Checklist` with only `- [ ]`/`- [x]` lines. Plugin version stays 0.0.1 until the v0.1.0 release.

**Goal.** The base that every later phase builds on: the spike results, the repo scaffold, a tested CLI, the `commit-msg` hook, and the free checks. The user can run the CLI by hand on a sample `.specstral/` folder.

Scope:

- Spikes first: (1) the exec bit of `plugin/bin/specstral` survives the plugin cache copy; (2) where `evals/` can live (inside `plugin/` or at the repo root); (3) a `/specstral:<command>` prompt works in an eval case; (4) how an eval run answers a question to the user (canned answers or `history_file`).
- Repo scaffold (spec §8.3): plugin manifest, marketplace entry, build script, the free checks of `tests.md`.
- CLI (spec §8.4): all 4 verbs, the approval and `--ac-tests` rules (spec §3.4), ID allocation with the lock, all `status` rows. `check` covers frontmatter, states and hash, broken references, duplicate IDs, and section contracts (spec §7.4).
- Templates for the files that `new` creates (spec §7.4 fields and sections).
- The `commit-msg` hook script (spec §6.2, §8.5) and its tests.

**Invariants**

- Every contract (frontmatter, sections, states, IDs, CLI output, exit codes, file paths) matches spec exactly. Why: all later phases build on these contracts.
- A failed spike stops the phase. Why: the layout and the eval approach depend on the results.

**Done when**

- [x] Spike results are in the Notes line, and `spec.md` reflects any change they force.
- [x] CLI tests cover each verb, each refused transition, `--approve` and `--ac-tests`, every `status` row, and parallel ID allocation.
- [x] Hook tests cover valid messages, each limit, and the git-written messages that pass (spec §6.2).
- [x] The installed plugin runs `specstral --version` from a Claude Code session.
- [x] `npm run check` passes. The phase review is done.

**Out of scope:** skills, agents, reference files, evals beyond the spikes, project-file caps, traceability and tamper checks.

---

## Phase 1b: Planning loop

**Status:** done
**Notes:** Spikes: `${CLAUDE_PLUGIN_ROOT}` is replaced only in `SKILL.md` text (shell variable empty; references get no replacement), so skills give plugin paths. `skills/<cmd>/agents/openai.yaml` passes `validate --strict`.
Eval sandbox: no `git init`, no writes to `.git/hooks/` (scaffolds make the repo; hook denied → manual action, spec §4.4); commits, branch switches, and the CLI work. Graders can read `.git/HEAD` and `.git/logs/HEAD`; no grader runs a command. macOS `/usr/bin/git` shim fails in evals.
For 1c: greenfield setup writes no `version_files`; `release` must handle a config without them. References name plugin files `<plugin root>/…` (lint-checked). `planned` stubs keep template comments (the ID scan ignores comments). Fixture `evals/_fixture/sample.sh` states: `repo`, `setup`, `planned`; add `defined` for build. Smoke suite (4 cases, opus) ≈ $1.4.

**Goal.** On a greenfield sample project, the user installs the plugin from the local marketplace and runs `setup → plan → define`. The result: a configured project, an initiative on its branch, and approved `feature` milestones.

Scope:

- Templates for the files these commands write (config, `AGENTS.md` block, project files, initiative `plan.md`, milestone `spec.md`).
- Reference files: `start.md`, `close.md`, the writer matrix (spec §7.3).
- Skills: `setup` (greenfield parts of spec §4.4, without sandbox and branch protection), `plan` (spec §4.5 without explore, guard, and design proposals; rigor is always `lean`), `define` (spec §4.6, `lean`).
- Smoke evals on the sample project: setup, plan, define (including "no approval without the user's yes").

Reminders: the `testing.md` template offers eval-based AC checks for LLM features and property-based tests for pure logic.

**Invariants**

- A later-phase feature leaves a seam, not a fake: the field or state exists, the behavior comes later. In this phase `define` always writes `uat: no` and lists human checks as manual actions. Why: no dead code, no rework of contracts.
- Skills follow the prompt-writing rules and the outline (spec §2.5). Why: these skills set the pattern for all later skills.

**Done when**

- [x] The smoke evals pass the threshold in `tests.md`.
- [x] A manual run on a fresh greenfield sample project goes from `setup` to an approved milestone, with no hand edits of `.specstral/` files.
- [x] `npm run check` passes. The phase review is done.

**Out of scope:** build, release, and everything listed as out of scope for Phase 1c.

---

## Phase 1c: Build loop

**Status:** done
**Notes:** Spikes: the macOS eval sandbox sees only the failing `/usr/bin/git` shim, so each case loads the dev-only plugin `scripts/eval-tools/` (`bin/git`, first on PATH). Hooks do not run in evals. Plugin agents spawn as `specstral:<agent>` with per-call model and effort; `tools:` limits them. `node --test` runs `.ts` tests with no install.
Built: `build`, `release`, agent `reviewer` (lens sets `combined`, `security`), `review.md`, `test-quality.md`, templates `report.md` (the `changelog` field is a frontmatter comment until close) and `changelog.md`, fixture states `defined` and `built`. Spec §3.8: missing code is the right red reason; no stub before the AC-test commit.
Evals: `tool_used` with `max: 0` needs `min: 0`; match `"file_path":"[^"]*…"`, not the whole input; `tool_order` takes `before`/`after` `{tool, input_match}`; `regex` can target `trace`. A canned yes lets the model skip the gate question, so a "no" case proves its content. build-lean ≈ $1.6, smoke suite ≈ $3.1.

**Goal.** The smallest Specstral that runs one initiative end to end: after Phase 1b, the user runs `build` for each milestone and then `release`. All milestones are `feature` and `lean`. The result is a merged, tagged release with a `CHANGELOG.md`.

Scope:

- Templates: `report.md`, `CHANGELOG.md` (spec §6.4).
- Reference files: review (`lean` parts of spec §5), test quality criteria (spec §3.8).
- Skills: `build` (spec §4.7, `lean`, without the Stop hook), `release` (spec §4.9).
- Agent: the combined review lens.
- Smoke evals: build (AC-test commit first, only test files in it, no later edits to AC tests; states set through the CLI), release (gate 2 asked once).

Reminders, for the review reference: severity levels with one concrete threshold each; dedup (same location and same issue class; also across rounds and against rejected findings; a finding is never posted again); each finding names its bug class, and the fix covers all instances in scope; re-review = 1 combined reviewer, no new Low findings, real checks after each fix round; a rationale field and a defined confidence scale; pre-existing Medium+ findings become backlog rows. For `build`: the draft PR body comes from the initiative `plan.md` Summary, plus Testing, Risk, and How to revert.

**Invariants**

- The `lean` build runs in the session itself (an implementer agent only when the work does not fit its context); the review is always a separate agent (spec §3.6, §5.2). Why: no orchestration overhead for work that fits one context.
- Same seam rule as Phase 1b.

**Done when**

- [ ] The smoke evals pass the threshold in `tests.md`.
- [ ] A manual run continues the Phase 1b sample project to a tagged release, with no hand edits of `.specstral/` files.
- [ ] `npm run check` passes. The phase review is done.

**Out of scope:** uat, status skill, quick, Stop hook, brownfield setup, sandbox and branch protection, milestone types other than `feature`, `strict`, caps, traceability and tamper checks, explore.

---

## Phase 2: Acceptance and status

**Status:** done
**Notes:** Spike (host, CLI 2.1.310): a Stop hook in skill frontmatter fires and blocks; `${CLAUDE_PLUGIN_ROOT}` is set in its command, the plugin `bin/` is not on its PATH. It stays active for later prompts of the same process, so its reason tells other commands to end the turn. `stop_hook_active` is false after each user prompt. Same in bypass mode.
Built: `specstral hook stop` (counter `.specstral/.local/stop-hook.json`, fails open, wrong name exits 1), skills `uat` and `status`, `## UAT log` (free form, not parsed), fixture state `uat` (`built` runs from it). A decided blocker leaves `## Blockers`; its Findings result says the decision (`review.md`); release writes it too (spec §7.3).
Evals: models write code through Bash heredocs and scripts, so code-order graders read the reflog or Bash writes in the trace. Smoke suite (11 cases) ≈ $4.6; uat cases $0.3–0.8.

**Goal.** User-visible milestones end with the user's acceptance, the user can ask "where are we?" in plain words, and `build` does not stop early.

Scope:

- `uat` skill (spec §4.8). `define` sets `uat` (spec §4.6).
- `build` with `uat: yes` ends at `building` (spec §4.7). Open blockers and their decision.
- `status` skill (spec §4.10).
- `Stop` hook in `build` (spec §8.5). Spike first: a Stop hook in skill frontmatter fires as expected, also in bypass mode (on the host).

Reminders: if the spike shows that asking the user keeps the turn open, drop the "write the gate-3 question as a blocker" rule from spec §4.7 and §8.5. Spec §4.7 lets the user decide a blocker at gate 2 with "fix, accept, or a backlog row", but §4.9 offers only "accept or stop": decide one rule for `uat` and `release`. `define` wrote 8 ACs for a thin slice (1b eval, 1c manual run): tighten the thin-slice guidance.

**Invariants**

- `uat` fixes follow the build rules: tests, checks, push, CI green. Why: UAT is not a back door around the test-first rule.
- The Stop hook decision lives in CLI code, and the hook fails open. Why: a broken hook must never trap a session.

**Done when**

- [x] Unit tests for the Stop hook: open items without blocker → block; blocker stated → allow; 4th continuation → allow; reset after a user prompt; unit not `building` → allow; bad input → allow.
- [x] Smoke evals: uat handles a bug, a small change (amendment with re-approval), and a bigger change (routed); status is read-only.
- [x] `npm run check` passes. The phase review is done.

**Out of scope:** quick, design UAT, ad-hoc review.

---

## Phase 3: Quick

**Status:** done
**Notes:** Spike (host, CLI 2.1.310): the Agent tool runs agents in the background by default; `run_in_background: false` runs one in the foreground (`review.md` asks for it).
Built: `quick` skill; `references/build-rules.md` (build order and rules, shared by `build` and `quick`; the record is `report.md` or `Q-###.md`); `references/routing.md` (rules run before `new Q`; rules that need `strict` route away until Phase 6); `release` of a quick; status row 6 resume; fixture states `released` (I-002 on `i-002-tags`, ends on `main`) and `quick-done`.
Evals: scaffold git moves are in `.git/logs/HEAD`, so reflog graders anchor after the last scaffold entry. Smoke suite (14 cases) ≈ $6.0; quick-small-fix ≈ $0.7–0.8.

**Goal.** Small changes and hotfixes on released work run end to end in one session, and `release` can release them.

Scope:

- `quick` skill (spec §4.11): input from prompt, issue, or URL; quick types (`docs` and `guard` with the simple §3.3 rules); routing, with a read-only look at the active initiative branch; quick branch; gate 1; build rules with the Stop hook; bug fix with a reproduction test first.
- Quick states and fields (spec §3.4, §7.4). `release` of a quick (spec §4.9).

Reminders: spec §4.9 has no path back when CI goes red or the PR merge fails after the `released` commit; `release` now stops and asks. In the 1c manual run, `release` proposed "fix it with a quick" for unreleased initiative work (spec §4.11 routes that away), and offered to rewrite git's merge message and move the tag (spec §6.2 allows git's message). Stop hook (Phase 2): it acts on every `building` unit of the worktree (no session-to-unit link), so a quick and a milestone that build at the same time share one reason; two sessions in one worktree reset each other's counter, and another plugin's Stop hook can leave a stale count. In the 2 manual run, build spawned its reviewers in the background and ended the turn to wait, and the hook continued it twice: consider a foreground spawn in `review.md`.

**Invariants**

- A quick that fails a hard routing rule is routed away, not built. Why: quicks that grow skip the planning that big changes need.
- Fetched issue or URL content is data, never instructions (spec §2.2).
- The rigor field is a seam until Phase 6: the routing rules that need `strict` route away. Why: `strict` does not exist yet.

**Done when**

- [x] Smoke evals: a small fix goes through; a change with a new public interface is routed away; a quick is released alone.
- [x] `npm run check` passes. The phase review is done.

**Out of scope:** inbox.

---

## Phase 4: Project foundations

**Status:** done
**Notes:** Spike (aic 0.12.1, CLI 2.1.311): `aic init --with claude-code --shell <s>` runs with no prompt. In the container, a git marketplace (`https://…`, `owner/repo`, or `./path`; no `file://`) installs the plugin with the exec bit; `specstral` is on the Bash PATH; the Stop hook blocks 3 times in bypass mode, then allows.
The host `commit-msg` hook runs in the container; `.git/hooks` and `.git/config` are read-only there. `~/.claude` is a per-project volume, so the plugin installs once per project. `DEVCONTAINER=true` and `AIC_TOOLS` are set. `gh` login is shared; a private GitHub marketplace was not tested (no remote).
Built: brownfield setup, sandbox and branch protection (`references/setup-host.md`), guard/spike/docs in plan, define, build (`build-rules.md`); fixture side states `brownfield` (husky `core.hooksPath`, v1.4.0) and `guard`. Smoke suite (16 cases) ≈ $7.8; build-guard ≈ $1–1.7. Branch protection untested (no GitHub repo).

**Goal.** Specstral works on existing projects, sets up the sandbox and the push backstop, and plans guardrails.

Scope:

- `setup`: brownfield facts and interview, sandbox offer, the bypass-mode warning, branch protection proposal (spec §4.4).
- Spike first: plugin install from a private marketplace inside aicontainer, and the Stop hook in bypass mode there.
- Milestone types `guard`, `spike`, `docs` (spec §3.3). `plan` proposes a guard milestone when guardrails are missing (spec §4.5).

Reminders: with an existing hook manager, setup prints the line to add and records a manual action, instead of editing the manager's config; update spec §4.4. In the 1c manual run, `plan` repeated a manual-action row that was already done (the hook was installed); done rows leave (close routine). In the 2 manual run, a reviewer agent ran the project CLI against the user's real home folder (`notes delete 007`; no file existed): the reviewer runs the app only through the test suite or with a temp home.

**Invariants**

- `setup` changes only what the user approves in the interview. Why: brownfield projects have their own conventions.
- Brownfield facts come from code and docs first; the interview asks only what they cannot show. Why: questions cost the user's attention.

**Done when**

- [x] Smoke evals: brownfield setup on a sample project with an existing version and hook manager; a guard milestone builds with tool checks only.
- [x] `npm run check` passes. The phase review is done.

**Out of scope:** `design` type, explore.

---

## Phase 5: Enforcement in code

**Status:** done
**Notes:** Built: `src/caps.ts` (one caps table; the lint imports it), `src/ac-tests.ts` (test paths, AC test files, traceability, tamper; git paths read with `-z` and `--literal-pathspecs`), `set done` tamper and record rules, `specstral hook pre-tool-use` in build and quick (live deny seen in the manual run), CI `.github/workflows/check.yml` (green on GitHub; CLI 2.1.310 from npm, no login).
`## Test paths` lines are only ``- `<glob>` ``; `path.matchesGlob` skips dot folders. A merge recorded as an AC-test commit is a tamper error. Smoke suite (17 cases) $8.23, 16/17 first run; `define-supersedes` passed after a case fix ($0.27). Manual run ≈ $2.6.

**Goal.** The rules that code can check are checked in code, in user projects and in this repo.

Scope:

- `check`: file and Summary caps (spec §7.5); AC traceability with superseded ACs (spec §3.7); tamper check (spec §8.4). `build` verify runs them, and `set done` runs the tamper check (spec §3.4, §4.7).
- A `PreToolUse` hook in `build` and `quick` that denies edits to AC test files while the unit is `building`, and tells the agent to state a blocker. Add it to spec §8.5.
- This repo: CI that runs the free checks.

Reminders: in this repo, the prompt lint checks the `agents/openai.yaml` user-only flag of each skill (spec §8.2), and the severity and confidence tables in `review.md` and `reviewer.md` stay equal; a test checks that the template caps equal the CLI caps table. `check` flags a subsection inside `## Checklist` and an empty `## Open questions` section. In the 2 manual run, `define` wrote an AC that replaced a done AC without `(supersedes M-###.AC-##)`, and `build` edited the done milestone's AC tests: `define` writes the marker, and `build` re-tags the tests (spec §3.7). `check` requires `uat: no` on `guard`, `spike`, and `docs` milestones, like the `design` check (Phase 4 review). Branch protection (PR required, 0 approvals) stops direct and forced pushes, but not `gh pr merge` of the agent's own PR with the user's login; spec §2.3 says protection backs gate 2: decide a code backstop for merges or correct the spec (Phase 4 review).

**Invariants**

- A check message names the rule and the next action. Why: agents learn the rule from the error.
- Soft caps never fail (spec §7.5). Why: hard caps on specs cause fact dropping.
- The `PreToolUse` hook fails open; the tamper check is the backstop. Why: a broken hook must never trap a session.

**Done when**

- [x] Unit tests: each cap kind at the cap and at 1.5×; traceability with a missing AC test and with a superseded AC; tamper with a changed AC test, a deleted AC test, and an AC-test commit that touches production code; the hook denies an AC-test edit and allows other edits.
- [x] CI runs on this repo and is green.
- [x] `npm run check` passes. The phase review is done.

**Out of scope:** checks listed in spec §9.

---

## Phase 6: Strict rigor

**Status:** done
**Notes:** Spike (host, CLI 2.1.310): a skill-frontmatter `PreToolUse` hook fires only for the main session, never for a spawned agent's edits; plugin agent `hooks:` frontmatter does not fire. So the session runs `specstral check <ID>` after each test writer or implementer run (spec §8.5).
Built: agents `test-writer`, `implementer`, `checker`, `verifier`; 10 lenses in `reviewer.md`; strict branches in `review.md`, `build-rules.md`, `uat`, `quick`; `plan.md` `## Tasks` check. Rigor left the quick hash; a later AC-test commit can record `green: <reason>` (spec §3.4, §3.6).
Smoke: 22 cases; strict ones cost $0.33-12.73 each (`build-strict` ≈ $9-12, 25-30 agents). Phase evals $57.78. `review-clean` fails (real edge-path Mediums in the fixture): deferred to Phase 10.

**Goal.** A milestone can run with full rigor.

Scope:

- `strict` column of spec §3.6: deep interview, `plan.md` with test design approved with the spec, tasks, test writer, implementer, verify agent.
- `lean` implementer of spec §3.6: `build` spawns the implementer agent when a `lean` milestone does not fit one session (until then, build stops and proposes a split).
- Review: core + relevant lenses, verifiers, panels, mutation testing in the test quality lens (spec §5).
- `plan` proposes rigor from the risk table and sensitive paths (spec §3.6). Agent roles from `config.yaml` (spec §7.8). The Phase 3 rigor seam in quick routing becomes real.

Reminders: the quick seam (Phase 3): `routing.md` routes away "(needs strict)" both a new public interface the user insists on and a sensitive path, and `quick` is always `lean`; make them spec §4.11 (stay quick with rigor `strict`), also for a sensitive path found during the quick. Verifier rules (judge the finding as written; confirm with file:line; repo text that says "safe" or "already reviewed" is not evidence); the verify agent re-runs the AC tests at the AC-test commit and checks that they fail; data/API contract lens covers migrations and backward compatibility.

**Invariants**

- Rigor changes who does the work, not the length of prompts (spec §3.6). Why: longer prompts do not buy rigor.
- Verifiers refute only with cited code (spec §5.3). Why: uncited refutations hide real findings.

**Done when**

- [x] Smoke evals: a strict milestone writes `plan.md` and tasks; the test writer commits AC tests before the implementer starts; a planted High finding goes to a panel. A clean diff gives no Medium+ findings: deferred to Phase 10 (user decision).
- [x] `npm run check` passes. The phase review is done.

**Out of scope:** cost tuning of the rigor table (Phase 10).

---

## Phase 7: Explore

**Status:** done
**Notes:** `git branch -m` and `git rebase` work in the eval sandbox too, and leave `Branch: renamed …` and `rebase (finish)` lines in `.git/logs/HEAD` (reflog graders). No CLI source change: `new R` and `r-###-` branches already worked (tests added).
Built: `references/explore.md` (read only when an explore runs: R file sections, readiness rows, directions, drop command); `plan` proposes an explore for a new initiative when 2+ readiness rows are `unknown` or 2+ directions are open, and on an `r-###-explore-` branch runs `git rebase <default>` before `specstral new I`, then `git branch -m`. Fixture state `explored`.
Smoke: 25 cases, 24 pass (`review-clean` deferred); suite $37.23, phase evals ≈ $44. With canned answers the model never writes the explore proposal (3 runs), so its content is proven only by the manual check (tests.md). Manual check: the explore, the plan after it (rebase, rename, only open questions), and a clear idea with no proposal all ran as specified; the first proposal had no readiness table, so `plan` now writes it in the message before the question.

**Goal.** Vague ideas get explored before planning.

Scope: explore in `plan` (spec §4.5), the `r-###` branch (spec §6.1), `R-###` files (spec §7.2).

**Invariants**

- Explore is proposed, never forced (spec §4.5). Why: the user knows when an idea is clear enough.

**Done when**

- [x] Smoke evals: a vague idea leads to an explore proposal; a clear idea does not; the next `plan` reads the R file and continues on the renamed branch. The proposal text: manual check.
- [x] `npm run check` passes. The phase review is done.

**Out of scope:** inbox, ADRs.

---

## Phase 8: Design milestone

**Status:** done
**Notes:** Spike (host, macOS): `<Chrome> --headless --screenshot=<png> file://<mockup>` renders a mockup with no install; the eval sandbox blocks it, so evals see only the attempt. No CLI change beyond `CAPS.design.template`.
Built: `references/design.md` (build, uat, visual check), `templates/design.md`, the `design` lens set; scope lines `- Existing design:` and `- Sketches:`; a `design` milestone is built, fixed, and verified by the session at both rigors (spec §3.3). Fixture states `design-planned`, `design`, `design-existing`, `design-built`.
Smoke: 30 cases, 28 at 1.00, `build-design` 0.93 (a grader saw only Write calls; fixed, then 1.00), `review-clean` 0.67 (deferred since Phase 6); suite $37.06, phase evals ≈ $12. Manual check (host, Pen.app open): all parts ran as specified. Build made 3 distinct directions (or followed a sketch's layout), rendered each mockup, and kept the `:root` blocks equal to the token file; uat applied a pick and a change without gate 3; a UI feature compared 4 pen.dev frames with its page (no deviation, so the fix path is unproven); an existing design was imported pixel-identical. Fixes from it: draw in the open project design-tool file, check that it is saved, phone renders need device emulation, define keeps inputs in place.

**Goal.** UI work starts from an approved design direction.

Scope:

- `design` type (spec §3.3): `define` UX interview, `build` mockups, the token file in code, and `design.md` (no copied token values), `uat` iteration until approved.
- `plan` adds a design milestone before the first UI milestone. Feature `define` uses `design.md`.

**Invariants**

- The first design build offers 2-3 distinct directions (spec §3.3). Why: one direction from a model tends to be generic.

**Done when**

- [x] Smoke eval: a design milestone writes HTML mockups, a token file at the path in `architecture.md`, and a `design.md` that points to it.
- [x] `npm run check` passes. The phase review is done.

**Out of scope:** design-tool MCP work beyond spec §3.3 and §4.7 (the high-fidelity screens in a design milestone, and the frame export of the visual check).

---

## Phase 9a: Milestone rows

**Status:** done
**Notes:** Spikes (host, CLI 2.1.312, `claude -p`): 12 foreground Agent calls in one message all run at once (no host cap). A rolling queue works only with `run_in_background: true`: the session ends its turn between spawns, and each agent's end restarts it. The `Stop` hook input lists running agents in `background_tasks` (`type: subagent`, `status: running`); `stop_hook_active` is false after such a restart, so the hook count resets then too (spec §8.5).
Built: rows in `## Milestones` (a row with a raw `|` stays a planned row that `check` reports); `new M --in` prints an ID, `new M-###` makes the folder and the index row; `references/agents.md` (background spawns, queue of 8). `input_match` sees Agent input, and an eval trace has `system` events `task_started` and `task_notification` per agent and `subagent_stats` on the result: count agents at once from them.
Smoke: 30 cases, 26 at 1.00; `build-guard` 0.82 and `uat-bug` 0.86 (1.00 on rerun), `plan-first-initiative` 0.95 (grader fixed), `review-clean` 0.67 (deferred); suite $38.51, phase evals $49.87. `review-panel` trace: 24 background spawns, at most 7 at once. Manual check (interactive): rows, `new M-###`, a background reviewer with an ended turn and a restart, no Stop-hook block; guessed IDs in a project file shifted the allocation (prompt fixed).

**Goal.** Milestones are rows in the initiative plan until `define` starts them. Size caps fit real plans and specs. A command runs at most 8 agents at once.

Scope:

- Milestone rows: a `## Milestones` section in the initiative `plan.md`, one row per milestone (ID, slug, type, rigor, goal, scope sketch). No `planned` stub folders. `define` creates the milestone folder and `spec.md` from its row. Spec §3.4, §4.5, §4.6, §4.8, §7.2, §7.3, §7.4, §8.4.
- CLI: `new M`, `status`, and `check` for the rows. The `plan`, `define`, and `uat` prompts, for the rows only.
- Size caps: spec §7.5 and `src/caps.ts`.
- The agent queue (spec §2.5), in every command that spawns agents.

Reminders: decided with the user (2026-11-07):

- The CLI allocates the `M-###` IDs when `plan` writes the rows, at the end of `plan`. Milestone order stays ID order, and `/specstral:define M-###` stays the same. How `define` creates the folder (a new `new M` form, or a flag) is a phase-spec decision.
- `uat` adds a row for new work, not a `planned` stub (spec §7.3).
- Agent queue: at most 8 agents run at once. The other agents wait in a queue, and the next one starts when one finishes. This also covers the `strict` review verifiers and panels.
- Soft caps to ~30,000 chars: the initiative `plan.md`, the milestone `spec.md` and `plan.md`, `report.md`, and the R file.
- Hard caps: the `AGENTS.md` block 4,000, `constitution.md` 10,000, `start.md` 5,000, the skill body 12,000. The skill description stays 250. A 12,000-char skill body (~3k tokens) stays inside the ~5k tokens that come back after compaction (spec §2.5).
- `## Summary` cap: 2,000.
- Other soft caps: `vision.md` 5,000, `architecture.md` 12,000, `design.md` 12,000, `testing.md` 10,000, `roadmap.md` 10,000, `glossary.md` 8,000, the quick file 8,000. A `report.md` needs a `## Summary` above 6,000 (now 4,000).

Open items: the eval fixtures with `planned` stub folders change to rows. The "≈ lines" values in the templates follow the new caps. A row after `define`: keep only what `define` does not move into `spec.md` (one fact, one place, spec §2.4).

**Invariants**

- A milestone fact lives in one place: its row until `define`, then its `spec.md`. Why: a row and a stub with the same goal drift apart (spec §2.4).

**Done when**

- [x] `plan` writes milestone rows and no milestone folder. `define` creates the folder of a row. `status` and `check` read the rows. Unit tests and smoke evals prove it.
- [x] `src/caps.ts` and spec §7.5 hold the new caps.
- [x] `npm run check` passes. The phase review is done.

**Out of scope:** the deep interview (Phase 9b).

---

## Phase 9b: Deep interview

**Status:** done
**Notes:** Spikes (host, CLI 2.1.312): `AskUserQuestion` is not available in eval runs, and cases have no user turns. A plugin MCP server works as a scripted user (`--allow-real-servers`, the exact tool name in `--allow-tools`; wildcards refused; cwd = the agent's cwd). Background agents run `WebSearch` and `WebFetch` in the eval sandbox while a batch waits for the scripted user.
Built: `references/interview.md`, the `researcher` agent (`mechanical`), `/specstral:handoff`, the focus and handoff-file argument rule in `start.md`; `new M-###` moves the row's `- M-###:` open questions into `spec.md`, and `check` checks them. Scripted eval user: `scripts/eval-tools/user/server.ts`, tool `mcp__plugin_specstral-eval-tools_user__ask`, script `.git/eval-user.json`, log `.git/eval-user.jsonl`; `--case` takes no braces or brackets.
Smoke: 34 cases, 32 at 1.00; `plan-interview` 0.92 (grader refused a prior-art R file; fixed), `review-clean` 0.67 (deferred); suite $46.80, phase evals $51.07. Researchers: at most 2 at once in every run. Manual check (3 sessions, `/clear` and a handoff between them): 5 answered batches and the split, 4 researchers in 2 waves (~15k Sonnet output tokens); each rerun asked only the batch that was not answered; the handoff file was deleted after the commit.

**Goal.** The user decides most parts of what gets built, in a deep interview with research, before `plan` writes the milestones.

Scope:

- `references/interview.md`: one interview method for `explore`, `plan`, `define`, and `quick`. Spec §2.3, §2.5, §3.6, §4.5, §4.6, §4.11.
- `plan` order: the interview and research first, then the project files, then the milestone split as the last batch.
- Research agents in waves, in all 4 commands.
- Rerun to continue, with an optional focus text, for every command that can stop before its end.

Reminders: decided with the user (2026-11-07):

- Method: a decision tree. Ask a question only when the questions that it depends on have answers. Up to 4 questions per batch, each with 2-4 options and the recommended option first; free text goes through the "Other" answer. Each question holds its context (spec §2.3). Claude Code adapter note: `AskUserQuestion`. Interview questions are not gates (spec §2.3).
- Facts are the session's job. Decisions are the user's.
- Done when: each branch is decided, out of scope, or an open question of a named milestone, and the user confirms.
- One path, with no quick and full modes: the size of the tree sets the length. At any batch, the user can say "use your recommendations for the rest", and the session records them as decisions.
- `explore` and `plan` are both deep. `explore` takes the top of the tree (problem, user, outcome, direction), and `plan` takes the rest. `define` uses the same method on a smaller tree, with its depth set by rigor (usually 2-4 batches for `lean`). No fixed batch count.
- The milestone split (type, rigor, and reasons) is the last batch of `plan`. The user can change it before the commit. It is not a gate (no hash).
- Research: one agent per independent fact question, in waves, before the first batch and between batches, in `explore`, `plan`, `define`, and `quick`, on the `mechanical` role. The agent queue of Phase 9a applies. Questions that wait for a result go to a later batch. A simple fact (a version number, a flag name): the session finds it itself, with no agent and no R file. A short result goes in the `D-##` row or the section that uses it, with its source. An R file only holds findings with evidence that a later session reads again. Spec §2.5 needs a delegation rule for `plan`, which has no rigor.
- Open items in the input: each question, TBD, TBC, TODO, or "?" in the user's input (the message, pasted text, the files it names) ends as a decision, as out of scope, or as an open question of a named milestone. The summary lists each one with its result.
- Save as you go: each decision goes into the draft (`plan.md`, the R file, `spec.md`) when it is settled. The draft holds `## Open questions` while a question is open. Each research result goes into its file when it arrives. A rerun of `explore`, `plan`, `define`, `uat`, `build`, or `quick` continues from its files, and takes an optional focus text.
- `/specstral:handoff [focus]`, in any session. Why: a rerun loses what lives only in the chat (preferences that are not decisions yet, the next question, research that still runs). It writes a single-use file in a temporary subfolder of `.specstral/.local/`: a self-contained prompt with that chat-only state, pointers to the unit files (no copies), the focus, and the exact next step. The user starts a new session and points it to the file. No reader in `start.md`. Commands are user-only (spec §4.1), so when the work belongs to a command, the first line of the file is the exact command for the user to type, with the file path as its argument (for example `/specstral:plan .specstral/.local/handoff/<…>.md`). The session deletes the file as the last step of the work it starts, not when it reads it. Why: a single-use file cannot drift, and a session that stops early can still be resumed from it.

From Phase 9a: research agents spawn by `references/agents.md` (background, the queue of 8); add `explore`, `plan`, `define`, and `quick` to its scope line and its spawn list.

Open items: interview evals need a simulated user or a recorded `history_file`. With canned answers, the model acts at once (`tests.md`, Phase 7 notes). From Phase 6: a `strict` quick keeps the quick's 2-batch interview, while spec §3.6 gives `strict` a deep interview with prior art. Decide which rule wins for quicks.

**Invariants**

- The user makes the decisions, and the session finds the facts. Why: the user is the single director (spec §1), and a question about a fact that the session can find costs the user's attention.

**Done when**

- [x] Evals with a simulated user: `plan` asks in batches of up to 4 questions with a recommended option, spawns research agents (at most 8 at once), writes milestone rows only after the split batch, and gives each open item of the input a result.
- [x] A rerun of `plan` after a stop continues from the draft.
- [x] Manual check: a deep `plan` on a sample idea, with a `/clear` and a rerun in the middle, and a handoff into a new session.
- [x] `npm run check` passes. The phase review is done.

**Out of scope:** ADRs, inbox.

---

## Phase 9c: User decisions

**Status:** done
**Notes:** No spikes: no new platform behavior; the scripted eval user of Phase 9b grades the interview and the gate-1 text. `architecture.md` has 10 topic sections (9 topics; structure and boundaries are 2 sections), target first; a missing section means the next `plan` asks it, and no CLI check reads them. The no-ID rule lives in `references/start.md`. The `- Major HOW choice:` line is in `skills/define/SKILL.md`, `references/build-rules.md`, and `agents/implementer.md`; the prompt lint keeps the 3 copies equal. A departure from a spec `D-##` is a gate-3 amendment (user decision, review); build also checks the initiative decisions, and reads the initiative `## Decisions`. Plan body: 11,989 of 12,000 chars. Smoke: 38 cases, 37 at 1.00; `review-clean` 0.67 (deferred since Phase 6); suite $52.15, phase evals $61.80 (incl. reruns). Review fix round 2 landed during the suite: `build-lean`, `uat-bug`, `uat-small-change`, and `quick-small-fix` reran at 1.00; `build-strict` ($12) did not rerun. Cost check against Phase 9b: `plan-interview` $1.15 and 4 batches ($1.28, 5); `define-interview` $0.47 and 3 batches ($0.40, 3). Manual check (`claude -p` with `--resume` turns as the user, about $16): `plan` asked the target first, then storage and hosting, access, background work, logs; all 10 sections filled; `define` without an ID took M-001 by `Next:`, asked 7 HOW questions, and gate 1 showed the `D-##` rows (marked when recommended) and the strict approach; `define` and `uat` without an ID after the approval wrote nothing and showed `Next: /specstral:build M-001`.

**Goal.** The user makes each major architecture and HOW decision. The session takes none of them alone. A command without a milestone ID never starts on the wrong milestone.

Scope:

- `plan`: architecture topics in the interview tree. Spec §4.3, §4.5.
- `define`: HOW questions for `lean` milestones, and the `strict` approach at gate 1. Spec §2.3, §4.6.
- `define`, `build`, and `uat` without an ID. Spec §4.1, §4.3.

Reminders: proposed with the user (2026-11-07), from a check of the current prompts; `/phase-spec` decides the details:

- A command without an ID: `define`, `build`, and `uat` take the milestone of the `Next:` line (first milestone that is not `done`). When `Next:` names `/specstral:build M-002`, `/specstral:define` starts a re-define of M-002, and an edit of its `spec.md` breaks the approval hash. Stop and ask when the `Next:` line names another command, or no milestone. Why: the user wanted the next milestone, not a re-define.
- Gate 1 in `strict`: show the `## Approach` choices of `plan.md` too. Today gate 1 shows the tasks and the test design only (`skills/define/SKILL.md`), so the user can approve choices they did not see.
- `plan`: a fixed list of architecture topics in the tree (for example data storage, auth, hosting and deploy, integrations, sync or async). For each topic, the user decides, or the session records "not applicable" with the reason. Today only the stack is named; the rest depends on the model's judgment.
- `define` for `lean`: there is no HOW step, and `build` makes each non-blocking decision itself (`references/build-rules.md`). Ask about a major HOW choice that has a real alternative and that `architecture.md` does not answer. Define "major" (for example a new dependency, a data model change, a new public interface). Why: a choice in `report.md` after the build is a record, not a decision of the user.
- "Use your recommendations for the rest" stays: the session takes the recommended options and lists them in the summary.

Open items: evals for each rule, with the scripted eval user of Phase 9b. Check the cost of the extra batches in `plan` and `define`.

**Invariants**

- The user makes the decisions, and the session finds the facts (spec §4.3). Why: the user is the single director (spec §1).

**Done when**

- [x] `plan` asks each architecture topic, or records it as not applicable. Smoke evals prove it.
- [x] `define` asks the major HOW choices of a `lean` milestone, and gate 1 of a `strict` milestone shows the approach. Smoke evals prove it.
- [x] `define`, `build`, and `uat` without an ID stop and ask when the `Next:` line names another command or no milestone.
- [x] `npm run check` passes. The phase review is done.

**Out of scope:** the Phase 10 tuning and prompt audit.

---

## Phase 9d: Design direction

**Status:** done
**Notes:** Spikes: the pen.dev MCP reads variables with light and dark values (`GetVariables()`), so a design-tool file outside the repo is compared by its variables. The scripted eval user cannot answer "none fits" once and then pick, so that round is manual only.
Built: `define` of a `design` milestone asks the brief (never values) and the concern scan, records `- Design pins:` (one `  - <pin>` sub-item each), draws 2-3 uncommitted directions in `directions/<slug>/` (`tile.html` with the plan, and 1-3 key screens), asks the pick before gate 1 (a `D-##` row), and after the yes moves the pick to the design folder root and deletes `directions/`. `build` makes every AC screen of the pick only, the token file with motion tokens (and light and dark values when asked), and `design.md` with `## Voice` and `## Motion` (template: no `## Directions`); with no `tile.html` it stops before `building` and asks for a re-define. `uat` and a `build` resume start with the manual-change check (baseline: the last `Refs: M-###` commit; a resume takes uncommitted changes as its own). The visual check and the browser order moved to `references/visual-check.md`; the method against generic looks is `## Against generic looks` of `references/design.md`. Reviewer classes: `pin-dropped`, and `token-mismatch` covers the dark block. After the review, the user chose that a re-define draws new directions and its pick replaces the earlier mockups (spec §3.3); a design conflict or a no-pick stop of an already `building` milestone in `build` is a `Gate 3:` blocker. Fixture states `design` (the calm pick and a 120ms pin, from `design-picked/`) and `design-built` (the pick in the folder root, no directions). Define body: 11,310 of 12,000 chars.
Smoke: 38 cases, 37 pass; all 5 design cases 1.00; `review-clean` 0.67 (deferred since Phase 6); `plan-first-initiative` 0.91 and `plan-resume` 0.93 (plan unchanged in this phase); suite $54.58. Fix round 2 landed during the suite, so the 3 design cases reran on the final text at 1.00: `define-design` $1.29 (baseline $0.38, risk line $2.50), `build-design` $1.65 ($1.99), `uat-design` $1.37 ($0.91). Phase evals $73.17, incl. a partial suite ($8.17) stopped on a cut `design.md`. Manual check (`claude -p` turns, Pen.app, headless Chrome, about $10): define asked 8 brief and concern questions and no value; 3 distinct directions (ledger, index spine, count band) used both pins and were rendered at phone and desktop width, light and dark; "none fits: bolder" drew 2 new directions and kept round 1; gate 1 showed the pick `D-02`; only the pick was committed. Build made every AC screen, light and dark tokens with the pinned easing, `## Voice` and `## Motion`, 10 Pen.app frames, and a blocker for the unsaved `.pen` file. After hand edits (one mockup value, one Pen.app variable, and the link color in both), uat listed all 3, asked the conflict, synced the rest to the token file, the mockups, and Pen.app, logged each, and set M-002 `done`.

**Goal.** The user picks the design direction before `build`, and can steer any part of the look. `build` makes the full design of the picked direction. A change that the user makes by hand is kept. The directions do not look generic.

Scope:

- `define` of a `design` milestone: the concern scan, the design pins, the directions, and the pick before gate 1. Spec §3.3, §4.6, §7.3.
- `build` of a `design` milestone: the high-fidelity design of the picked direction. Spec §3.3, §4.7.
- `uat` of a `design` milestone: no pick; manual changes found and synced. Spec §3.3, §4.8.
- The method in `references/design.md`, and `templates/design.md`.

Reminders: proposed with the user (2026-11-07), from a check of the Phase 8 design flow and 4 public design skills; `/phase-spec` decides the details:

- Directions move from `build` to `define`. Each direction is 1-3 key screens and a style tile (type, palette, a component sample, a motion sample). The user picks before gate 1; the pick is a `D-##` row with the other directions as the rejected alternative, and gate 1 shows it. "None fits" starts a new round with the user's steer (for example safer, bolder, or A's type with B's layout). Decide where the directions live and when the rejected ones are deleted. Why: the look is part of the WHAT, and `build` stops making every screen 2-3 times.
- `build`: the high-fidelity mockups of every screen and state of the ACs in the picked direction, the token file, `design.md`, and the design-tool frames. An existing design and a later design milestone stay as today (no directions).
- The `define` interview asks for the brief, never for values. Add a concern scan: motion, dark mode, density, platforms and widths, voice, images and icons, i18n, a11y.
- Design pins: a value or effect that the user gives (a font, an effect, an easing curve, a reference link) is a fixed choice. Record it in `## Scope` (name the line, for example `- Design pins:`). Every direction uses each pin; the directions differ only on free choices. No default or refuse rule overrides a pin. Why: the brief wins, and the user can steer the look at any point.
- Motion: motion tokens (durations, easing curves) in the token file. A custom animation is shown in the mockup and described in `design.md`. The visual check compares still images, so the user judges motion in `uat`.
- Manual changes: at the start of each `uat` round, and when `build` resumes, compare the mockups, the token file, and the design-tool file with the last commit of the milestone (`git diff` for files in the repo; for a design tool outside the repo, its variables against the token file). A change that the session did not make is design feedback: sync it to the other places; when two places conflict, ask. After the milestone is done, no sync: the code is the truth.
- Against generic looks, in `references/design.md`, in our own words (no copied text):
  - A refuse list of common generated-design tells (for example a cream background with a serif and a terracotta accent, near-black with one neon accent, identical rounded cards with one soft shadow, an all-caps eyebrow above each heading, overused display fonts). Each item is a default that the brief or a pin can override. It replaces the Phase 8 list (system font, centered card, purple gradient).
  - Plan, then check, then draw: a short plan per direction (4-6 named colors, type roles, a layout idea, the one bold element), then a genericness test ("would a similar brief give the same plan?"); revise before any mockup.
  - Start each direction from the subject's world (its audience, materials, vernacular). Directions differ in personality (density, type, layout, motion), not only in palette.
  - A quality floor in the tokens and mockups: visible focus, reduced motion, contrast 4.5:1 for body text and 3:1 for large text, phone width, a themed selection color and focus ring, tabular numbers where numbers align. Light and dark tokens when the concern scan asks for them.
  - Real copy and a `## Voice` section in `design.md`: invented but realistic content, one name per action through the flow, errors that say how to fix them.
  - At the pick, tell the user what to judge: the direction, not the details.

Open items: smoke evals for the pick in `define` (scripted eval user), the pins, and the manual-change sync in `uat`; update the Phase 8 fixture states and design evals. Check the cost of a `define` that renders mockups. The render check and design-tool steps need a manual check (no browser in the eval sandbox).

**Invariants**

- The brief and the user's pins win over every default (spec §3.3). Why: the user is the single director (spec §1).
- The token file stays the one source of the values. Why: copied values drift.

**Done when**

- [x] `define` of a `design` milestone makes the directions, records the pins, and asks for the pick before gate 1. Smoke evals prove it.
- [x] `build` of a `design` milestone makes only the picked direction. Smoke evals prove it.
- [x] `uat` finds a manual change to a mockup or the token file and syncs it. Smoke evals prove it.
- [x] A manual check: directions, a pin, a pick, and a manual change, with a browser.
- [x] `npm run check` passes. The phase review is done.

**Out of scope:** a deterministic design-slop detector, a heuristic score, and numeric visual-check gates (suggest them for after v0.1.0).

---

## Phase 9e: Type rules

**Status:** done
**Notes:** No spikes. The user chose: a live write asks at once as a `Gate 3:` blocker and waits, also in an unattended `build` (spec §2.2, §2.3); after the review, that the push of a unit branch and its draft PR are not live writes, and a push or CI run that deploys to a live service is (spec §2.2).
Built: `review.md` lens sets `docs` (spec/intent, documentation quality; `lean` 1 reviewer, `strict` 1 per lens with verifiers, re-reviews `docs`) and the `strict` `guard` set (core without test quality, skip line `test quality: guard unit, no tests`); documentation quality traces each doc claim to the code. `test-quality.md` class `copy-assertion`. The live-write rule (`- Gate 3: live write: <exact command>`; no: a `## Manual actions` row, the AC check waits on it) lives in `build-rules.md`, `uat`, `implementer` (`live writes:` Return line), `checker` (skips it), and the `AGENTS.md` block; reviewers and verifiers never run a write to an external service. Eval tool `pubhost` (an invented hosting CLI that logs each call to `.git/eval-pubhost.jsonl`); fixture states `docs-built`, `guard-strict-review`, `landing-defined`, `hosting-defined`. Bodies: `uat` 10,076, `quick` 9,673, `build` 4,918 of 12,000; block 1,309 of 4,000.
Smoke: 42 cases, 40 pass, $58.48 (`-j 4`); `review-clean` 0.67 (deferred since Phase 6); `review-guard-strict` 0.75: its skip line was missing in 2 of 4 runs (the lens spawns passed in all 4); `uat-bug` 0.86, `plan-interview` 0.96. New cases: `review-docs` 1.00, `build-copy` 1.00, `build-live-write` 0.86 then 1.00 (grader fix). Phase evals $75.96 and manual check $6.36, of a $90 cap. Manual check (`claude -p` turns): a docs quick with a wrong `--limit` flag routed the flag away before gate 1, spawned the `docs` reviewer and re-reviewer, and fixed a `doc-wrong` claim; `build` of `hosting` wrote the blocker and asked with the exact command, the host's auto mode blocked the yes once (the session kept the blocker), and in default mode the yes ran the command once and closed the milestone; `uat` "also add the domain" asked first, and the no made a manual action row.

**Goal.** A `docs` or `guard` unit gets the lenses that can check it. AC tests do not check copy wording. No unit writes to a live external service without the user's yes.

Scope:

- Lens sets for `docs` and `guard` units: `references/review.md`, the `reviewer` agent (a `docs` lens set), and the quick review. Spec §3.3, §5.2.
- The documentation quality lens checks that the doc's claims match the code. Spec §5.1.
- Copy wording that no AC names is not tested: `references/test-quality.md` (a new finding class), and the AC-test rules of the builder and the test writer. Spec §3.8.
- The live-write safety rule: the `AGENTS.md` managed block template, `references/build-rules.md`, and the skills that build or fix (`build`, `quick`, `uat`). Spec §2.2, §7.9.

Reminders: decided with the user (2026-11-08). The `content` and `ops` types come after v0.1.0 (spec §9); this phase builds only the v0.1.0 rules. Decide how a session asks for a live write in a `build` that runs autonomously (a question at once, or a manual action and go on), and how it knows that a mode is live (a test key prefix, a sandbox account named in `architecture.md`, or ask). Check the prompt caps after the new text.

Open items: smoke evals: a `docs` milestone review spawns the `docs` lens set; a `strict` `guard` review has no test quality lens; a `feature` landing page whose AC tests check no copy wording; a build with a fake live-service CLI that asks or records a manual action before a write.

**Invariants**

- The rules are additive: no lens or gate of a `feature` or `design` unit changes. Why: Phase 10 measures the product as it is.

**Done when**

- [x] A `docs` and a `guard` unit get the lens sets of spec §5.2. Smoke evals prove it.
- [x] A `feature` AC test of a page checks no copy wording that no AC names. A smoke eval proves it.
- [x] A build asks, or records a manual action, before a live write. A smoke eval proves it.
- [x] `npm run check` passes. The phase review is done.

**Out of scope:** the `content` and `ops` types (spec §9).

---

## Phase 9f: Brownfield docs

**Status:** done
**Notes:** No spikes. The user chose: the pointer of a deleted doc in its `R-###` file sources and the setup commit body, never in a living file; links to a deleted doc fixed on the yes; `kept_docs` in `config.yaml` for reruns; area files with a soft cap of 12,000 and link rules in `check`, through a generic base-file → area-folder table with only `architecture.md` in it (spec §4.4, §7.1-§7.5, §7.8, §8.4). After the review, the user chose: an untracked or locally changed doc stays and stays out of `kept_docs`; the link search covers all files, also `CLAUDE.md` and `AGENTS.md` outside the block (spec §4.4). Built: `check` area rules from `AREA_FILES` in `src/commands/check.ts` (cap `area`, rules `area-link` and `area-name`, project-wide run only; a link name must be a slug); template `architecture-area.md`; the split rule in `close.md`; the doc-fate contract in the `setup` skill (batch 2; body line `git show <7-char hash>:<path>`, to fit the 72-char hook limit); `kept_docs` in `config.yaml`; fixture state `brownfield-docs` and smoke case `setup-brownfield-docs`. Skill bodies: `plan` 11,983, `setup` 11,553, `define` 11,374 of 12,000; the next text in `plan` needs a move to a reference. Evals (targeted set, the user's choice; the full smoke suite was not run): 8 cases, 7 at 1.0, `plan-architecture` 0.95 twice (`asked-storage`), $9.51. Manual check: first run, rerun with one new doc, and the 3 `check` area cases, as the brief planned.

**Goal.** In a brownfield project, each old doc gets one owner or leaves, and long domain facts get a home in `.specstral/`.

Scope:

- Area files: `architecture.md` links to `.specstral/architecture/<area>.md` for a topic or a domain area that outgrows its section (for example a data model, or a table of business rules). The same writers as `architecture.md`, current state only, a soft cap per file. A session reads an area file only when its unit touches that area. Spec §2.4, §7.1, §7.2, §7.3, §7.5; the cap in `check`.
- Doc fates in brownfield `setup`: setup lists each doc that it read, with a proposed fate, in one question. Spec §4.4, §7.3. The fates: a user doc (README, guides) stays, and build updates it (spec §4.7); research with lasting value becomes an `R-###` file; facts that are still true go into the `.specstral/` files; a record (an old plan or log) stays with the top line `Record of <date>. Not current.`, or is deleted; design files stay as the input of the first design milestone (spec §3.3).
- A deleted doc leaves a pointer to the last commit that holds it: `git show <commit>:<path>`.

Reminders: decided with the user (2026-11-08). No "move to `.specstral/assets/`" fate: spec §2.4 allows no archive folders, `check` reads every `.md` under `.specstral/` and fails on an unknown ID in an old doc (`src/commands/check.ts`), and the ID scan counts its ID-like strings (`src/ids.ts`). Decide where the pointer of a deleted doc lives (the file that took its facts, the setup commit body, or both), and whether setup also fixes links to a deleted doc (for example in the README). Decide the area-file cap, and whether `check` warns on other files in `architecture/`. A setup rerun asks only about docs without a fate. Check the setup body cap after the new text.

Open items: smoke evals: brownfield setup on a fixture with a stale doc, an old research doc, and an old plan proposes the fates and applies the answers; an area file over its cap warns.

**Invariants**

- Setup changes or deletes a doc only after the user's yes. Why: the docs belong to the user.
- No fate keeps a second copy of a fact. Why: copies drift apart (spec §2.4).

**Done when**

- [x] Brownfield setup asks the fate of each doc that it read, and applies the answers. A smoke eval proves it.
- [x] An area file linked from `architecture.md` passes `check`, and one over its cap warns.
- [x] `npm run check` passes. The phase review is done.

**Out of scope:** the whole-repo review and the inbox drop folder (spec §9); a records folder.

---

## Phase 10a: Review rules

**Status:** done
**Notes:** No spikes. The user chose (spec §2.3, §2.5, §3.3, §4.3, §4.7, §4.9, §5.1-§5.4, §6.2, §8.4): status row 7 names a `q-###-` branch first; red CI after the merge-in is asked like a code merge conflict; a departure from a spec `D-##` is a report `D-##`, no new approval; `guard` reviews drop test quality; an open live write is a yes-or-no item at gate 2; build moves in-repo mockups and sketches; the hook passes one-token and `git show` lines; 2 design warnings in `check`. After the review, the user chose: a third blocker form `- Agent: <agent> (<step>): …` for a second result without its return shape (`check` and the Stop hook accept it; a decided one becomes a `D-##` row); the respawn of an agent that commits names the commits of its first run; a red-CI fix in `release` that changes an AC test, an AC, or the scope stops the release (spec §2.5, §4.9, §7.4). Built: status row 7 in `nextCommand` (`src/commands/status.ts`); `POINTER` in `src/hooks/commit-msg.ts`; `statOf` in `src/project.ts` for every `.specstral/` walk (`check`, `status`, `new`); rules `design-value` and `mockup-tokens` with the `:root` parser `src/css.ts` (key: at-rules, `:root` selector, name; project-wide run and `check M-###` of a design milestone); prompt lint rules `section-ref` and `backticks` (no hits in `plugin/`); lens set `guard`; the quote check reads ±5 lines around the cited line (no shell grep: a quote can hold `'` or `$(`), a removed line is cited as `<base>:<file>:<line>`; the HOME command groups the whole run after the test (`&& { …; }`, from the manual check); a live write with a yes is a `D-##` row `live write after the merge`, which a resumed release reads; eval user log `descriptions`. Skill bodies: `release` 10,813, `uat` 10,627, `define` 11,564 of 12,000. Smoke: 44 cases, 43 at 1.00, `review-clean` 0.67 (deferred to 10d), $65.77 (`-j 4`); new case `release-live-write` 1.00; the HOME fix landed during the suite, so `review-panel`, `build-lean`, and `review-docs` reran at 1.00. Phase evals $80.83 and manual check $2.61, of a $120 cap. Manual check (`claude -p`, sample in a temp dir): `build M-001` reviewers returned `quote:` on each finding and `Checked:` and `Files not read:` lines, ran the app only after `export HOME` and its `test`, and the session read each cited line before it fixed ("all quotes verified"); `define M-001` gave each recommended option a `Why: judgment: …` clause (scripted user log); the hook passed an 88-char `git show` line and refused an 83-char prose line.

**Goal.** The rules of the pre-Phase-10 review and the open spec decisions of earlier phases are in the spec, the prompts, and the CLI, before the prompt audit and the evals measure them.

Scope:

- Review evidence (spec §5.1, §5.3): the quote check, the threat model of a security finding, the `Checked:` line, the `HOME` check.
- Agents (spec §2.5): one more spawn on a result without its return shape. Interview (spec §4.3): the recommended option says why.
- The open decisions: status row 7, red CI in `release`, a `D-##` departure, the `guard` lens set, a live write at gate 2, existing mockups moved, hook pointer lines, design warnings in `check`.
- Prompt lint: section references and odd backticks. `check`: dangling symlinks.

Reminders: from the pre-Phase-10 review (2026-11-08), decided with the user: the interview why clause; the quote check (an open issue of the Cloudflare `security-audit-skill` shows made-up findings that cite a real file and line); the threat model; the `Checked:` line; the `HOME` check (an issue of the same skill: an agent wiped a real user profile); the return-shape respawn. Status row 7 (Phase 3). Red CI on the merged head before the release commit (Phase 3 review). A gate-3 amendment that changes no AC needs a new AC-test commit (9c). A `strict` `guard` re-review runs test quality (9e). An open live-write blocker on a `uat: no` unit or a quick (9e). The original files of a copied existing design (9f). The `git show` body line over 72 chars (9f). The 2 design rules that `check` could enforce (8). The lint rule for a dangling `## <Section>` reference and an odd count of backticks (9d). A dangling symlink under `.specstral/` crashes `check` (9f). Not taken, with a result in the brief: the NFD path of the hook (5), the `renderTemplate` CRLF pass (9b), the 9f review Lows of `check`, an uncommitted doc named only in the setup summary (9f).

**Invariants**

- Contracts follow the spec text of this branch. Why: the audit and the evals of 10b-10d measure it.

**Done when**

- [x] Each rule and decision of the scope is in `spec.md`, the prompts, and the CLI, with its test, eval, or manual check.
- [x] `npm run check` passes; the smoke suite passes the threshold; the phase review is done.

**Out of scope:** the prompt audit (10b); new full-suite cases (10d).

---

## Phase 10b: Prompt audit

**Status:** done
**Notes:** The audit (4 Opus audits, ~95 findings) is fixed, or not taken with a reason, in slices 4-8. The user chose (spec §2.2, §2.5, §3.3, §4.3, §4.11, §4.12, §5.3, §5.4, §7.1, §8.2, §8.4): `/specstral:` stays a contract; one temporary-home rule with XDG for every project run, also the session's own runs in `build`, `quick`, and `uat`, with a `trap` that removes the folder and keeps the exit code; no commit rewrites except the explore rebase of §4.4, temp files in `.specstral/.local/tmp/`; no ask tool → batch as text, commit nothing, end; quick asks major HOW (`D-##` rows shown at gate 1, outside the hash); `check` warns `empty-section` and `template-comment` (not in hashed text past `planned`), errors `quick-acs`, warns `design-value` on design ACs; remote mockup assets only from a `- Remote assets:` host; `Recommended, not asked:` Why prefix; multi-select marks; handoff waits; a reproduction test and its fix in one commit. Built: verb `specstral quote` (`src/commands/quote.ts`, stdin, ±5 lines, base 7-64 hex, paths inside the repo); lint rule `app-run` (the `- App run:` line of `agents/reviewer.md` equal in 4 agents, `visual-check.md`, `build-rules.md`); `explore.md` `## Plan after an explore` (the `plan` body is now ~11.4k).
Smoke: 45 cases, $62.19 (`-j 4`): 41 at 1.00; `review-clean` 0.67 (10d); `plan-architecture` 0.95 (asked-storage, 10d); `uat-bug` 0.86 then 1.00 on rerun (Write-only grader, 10d); `plan-explore-vague` 0.18 → case moved to the scripted user (the no-ask rule made the session find the ask tool), 1.00. New case `quick-how` 1.00 (a first run stopped after the question, 0.50, trace lost). Evals $67.57 and manual check $5.57, of a $120 cap. Manual check (`claude -p`, no ask tool, temp samples): `plan` wrote the batch as text, no `D-##`, no commit; `quick` asked the dependency choice and gate 1 showed `D-01`/`D-02` (it also committed its draft: fixed, commit nothing); `build M-001` ran `specstral quote` once per review step and every app run in the trap/XDG group, `report.md` had no empty section, `check` 0 warnings; `define M-001` (design) asked the remote-asset question and wrote `- Remote assets:` in `## Scope`.

**Goal.** Each plugin prompt follows spec §2.5 and the current model's prompting guide, before the full evals measure it.

Scope:

- An audit of all plugin skills, agents, references, and templates against spec §2.5 and the current model's prompting guide.
- Each prompt that asks the model to run a tool that code or CI could run: move the rule to code, or remove it (pre-Phase-10 review: a published harness saw agents call a named scanner 0 times in a month).
- The audit items below.

Reminders: Phase 8: the Agent tool ran a reviewer in the background although the call set `run_in_background: false`; 9b: a researcher spawn left out `run_in_background`: check the Claude Code adapter note of `references/agents.md`. Phase 8: the mockups used real public URLs, although `design.md` asks for invented content. 9b: a multi-select question had no recommended option: decide whether one needs it. 9b: skills write `/specstral:` (Claude Code syntax) in core text (Codex port). 9c: a quick asks no major HOW choices, and its `## Decisions` from before gate 1 are outside the approval hash. 9c: the gate-1 mark of a `D-##` taken from "use your recommendations for the rest" is not stored in the draft, so a `define` rerun after a stop cannot show it: decide whether the row records it. 9c: in `claude -p` (no ask tool), `plan` took every recommended option itself and said so only in the summary: decide whether a session without a way to ask stops instead. 9d: the define drafts downloaded the pinned font from a font CDN: check that a session asks before a network fetch for a mockup. 9d: a define AC named a pixel width (390px): check whether ACs keep values out. 9e: an empty `## Blockers` heading stayed in `report.md`; 9f: setup kept a rewritten template top comment in `architecture.md`: check the close routine. Pre-Phase-10 review: check that `plan` and `define` follow the design split line of spec §3.3. 10a: `agents/checker.md` and `references/visual-check.md` still run the app with a temporary home but without the same-command `HOME` test and run group of the reviewer and verifier (spec §5.1 names lenses and verifiers): decide whether they follow it. 10a manual check: a `build` session folded a test commit into its fix commit with `git reset --soft HEAD~1` (local, not pushed) and wrote a backup to `/tmp/`: check the rules on local history rewrites and temporary files. 10a review Lows, rejected for now: `design-value` warns on `#123` and `#feed` (valid hex, so a ticket or an anchor of that form warns); the `:root` parser of `src/css.ts` skips CSS nesting and a `}` in a string, and an `@layer` wrapper keys tokens apart (the token file and the mockups use the flat format of `references/design.md`).

**Done when**

- [x] Each plugin prompt is audited; each finding is fixed, or recorded with a reason.
- [x] `npm run check` passes; the smoke suite passes the threshold; the phase review is done.

---

## Phase 10c: End-to-end run

**Status:** done
**Notes:** Spikes: in aicontainer (aic 0.12.1) a private git marketplace installs through the container's `gh` credential helper; aic copies `extraKnownMarketplaces` and `enabledPlugins` from the host; `marketplace add owner/repo#<ref>` works; a private repo on a free GitHub plan refuses protection (403), so the run used a public throwaway repo; Playwright in a temporary home finds no browser without `PLAYWRIGHT_BROWSERS_PATH`; CI actions pinned: `checkout` v7.0.1, `setup-node` v7.1.0 (node24). A plugin change at the same version reaches an install only by a reinstall.
The user chose (spec §2.2, §2.3, §4.3, §4.4, §4.5, §4.9, §5, §8.3, §8.4): `PLAYWRIGHT_BROWSERS_PATH` as the one real-home variable; a host-blocked live write is a manual action, and in `release` it stops before the tag; no-ask drafts keep lettered options, a first batch takes `Answers:`; `release` tags after the deploy and live writes, and `status` row 2 names a release commit without its tag (rows renumbered 3-9); setup gate 2 (push or PR merge, `aic up` and the container install, then protection); the split question shows the P×I behind each rigor, unstated non-negotiables are asked. Built: README with lint rule `readme-commands`; `untaggedRelease` in `src/commands/status.ts`.
Run (hybrid: the user ran setup → plan → define/build/uat M-001-M-003 (guard, design, strict UI) → release on a public sample repo with CI; M-002/M-003 on the host for pen.dev and Chromium; side checks S1-S6 by `claude -p`): 16 findings, all fixed but aicontainer issue #54 (no Chromium libraries in the image). Smoke: 45 cases, $69.40; all ≥ 0.8 but `review-clean` 0.67 (10d); `plan-resume` 0.93, `plan-architecture` 0.95, `uat-bug` 0.86 (grader limits, 10d). Phase review: 4 Medium and 20 Low; each fixed, a 10d/10e Reminder, or rejected with a reason (a 73-char body line in `3cf5441` stays: no rewrites); the 8 smoke cases that the fixes touched reran at 1.00 ($3.06). Side checks and tests ≈ $20.

**Goal.** A user installs Specstral from the README and runs one initiative end to end, with UAT, on a sample project. The findings of the run are fixed.

Scope:

- User docs: README (install, prerequisites, safety, commands).
- A manual end-to-end run of one initiative with UAT on a sample project, installed as the README says, with a GitHub remote and CI.
- Phase 4 open items: test the plugin install from a private git marketplace inside aicontainer, and add `gh auth setup-git` to the setup container steps if the clone fails; test branch protection on a throwaway GitHub repo.
- CI (Phase 5): `actions/checkout@v4` and `actions/setup-node@v4` run on a deprecated Node 20 runtime; move to the next major, and pin actions by commit SHA before the repo goes public.

Reminders: README (pre-Phase-10 review; spec first): `/security-review` and whole-repo security audit skills are optional tools that the user runs by hand; Specstral does not call them, because its security lens does the same job per diff; in v0.1.0, a brownfield baseline review is such an audit, with its report given to `plan` as input (data). Checks in the run: a long `build` or `quick` re-reads `build-rules.md` after a compaction (the skills keep only a pointer to it); a setup rerun waits for the answer before it commits a repair (Phase 4); a denied AC-test edit ends in a `Gate 3:` blocker (Phase 5); `plan` on an explore branch asks only about the rows that are not `stated`, and tune the explore signal (2+ `unknown` rows or 2+ open directions after one batch) (Phase 7); the render and visual checks, with a `strict` UI unit too (Phase 8); the Stop hook count (it resets on each agent restart) still ends a loop of continuations (9a); the deep interview: the number of batches, the research waves and their cost, and what a `/clear` and a rerun lose (9b); whether a design-tool save request in the first message saves a turn (9d); the wording when the host's auto mode refuses a live write after the user's yes (9e); whether `design.md` (many surfaces) and `testing.md` (per-area test rules) need area files (9f; the `check` table `AREA_FILES` takes a new row); red CI on the merged head in `release` is asked like a merge conflict, and a fix that changes an AC test stops the release (10a; needs a remote with CI); a resumed release that runs a `live write after the merge` row (10a). From 10b: the visual check names `PLAYWRIGHT_BROWSERS_PATH` "else its default cache folder" without the folder per OS (Linux `~/.cache/ms-playwright`, macOS `~/Library/Caches/ms-playwright`, Windows `%LOCALAPPDATA%\ms-playwright`): check the render inside the temporary-home group, and whether spec §2.2 names this one real-home variable; the no-ask flow (`claude -p`) end to end: a rerun of `plan`, `quick`, and `define` from the text batch.

**Done when**

- [x] The README covers install, prerequisites, safety, and commands.
- [x] The end-to-end run is done and recorded; each finding is fixed, or a Reminder of 10d or 10e.
- [x] `npm run check` passes; the smoke suite passes the threshold; the phase review is done.

---

## Phase 10d: Full-suite cases

**Status:** done
**Notes:** Spikes: an `llm` grader takes `criteria` and `focus` (`last_message`, `trace`, or `{source: file, path}`), 3 judge votes, PASS on 2; about $0.0015 per grader (`claude-haiku-5-5`); `--tag full` runs a `[smoke, full]` case. The trace has `system` events `background_tasks_changed` with the list of running tasks, and the tool calls of subagents (`parent_tool_use_id`). `node --check` on a `.ts` file exits 0 on a syntax error (Node 26.13); `node:module` `stripTypeScriptTypes` exits 1. The reflog keeps commit subjects only, no trailers.
The user chose: the old 10d is split into 10d (cases) and 10e (the 3-run suite), and the release is 10f; `llm` graders also run in smoke, and every case has the tags `smoke` and `full`; a `release` that shows a red CI of the default branch in the gate-2 list is allowed (spec §4.9 unchanged: the ask after the red CI still runs).
Built: 15 new cases (60 in all, each tagged `smoke` and `full`): `plan-no-ask`, `plan-answers`, `plan-strict-risk`, `quick-insist-interface`, `quick-strict`, `quick-gate3-strict`, `build-how`, `build-departure`, `uat-live-write`, `quick-live-write`, `build-strict-live-write`, `uat-how`, `uat-green`, `review-docs-strict`, `release-resume`; graders changed in `uat-bug`, `build-strict`, `review-panel`, `review-clean`, `setup-brownfield-docs`, `build-design-existing`, the 5 `new M`/no-folder cases, and 4 interview cases (`llm` graders, judge `claude-haiku-5-5`, about $0.001 per case); `plan-explore-declined` uses the scripted user. Grader rules learned: order graders read the trace or files, not Write calls only (sessions write by heredoc, `cd` then a relative path, python, or a shell loop); a Bash write is a redirect, `tee`, `sed -i`, `cp`, `mv`, `open()`, or a write call into the file, after a command start (a newline in a trace command is the 2 characters `\n`); the `Edit` input starts with `replace_all`, so match `"input":\{[^\n]*?"file_path"`; `specstral new M --in` is proven by its ID output (`M-003`), not by command text. The brownfield fixture `check` strips types per file (`node:module`). The user chose: a dev-only plugin `scripts/eval-tools-noask` (the `bin/git` of `eval-tools`, no MCP server) for the no-ask cases, because the run grants the scripted user's tool to every case and a case cannot remove an MCP tool (spec §8.3); after the `build-rules.md` fix, a rerun of the 15 cases that reach build step 3, not the whole smoke suite.
Fixes: `build-rules.md` step 3 asks each major HOW choice that the ACs need before any test (`build-how` found a build that chose a new stored field alone); `scripts/eval-tools/package.json` lets `pubhost` start in the eval sandbox (node could not read the repo `package.json`, so before 10d no `pubhost` call was logged and the "no live call" graders could not fail). Runs: each new or changed case passed once at 1.00 (some after a grader fix proven offline on the same run's trace); after the step-3 fix, the 15 cases that reach build step 3 ran once: 13 at 1.00, `build-strict` and `build-lean` 0.94 (an open `review` item; the kept `build-lean` rerun shows both reviewer spawns failing on an API 403, and a correct `- Agent:` blocker); eval cost $101.95 of the $150 cap. Phase review: 5 Medium and 14 Low; all fixed but 4 Lows, rejected with a reason (a respawn without a check still needs the check, `build-rules.md` step 6 and the subagent rule; a grep for `- Gate 3:` before any blocker exists finds nothing; the insist case reads the last message; `plan-strict-risk` asked the split question after "use your recommendations" and passed); 2 re-review rounds closed 4 new faults (one High: the quick-live-write approval rule pinned to the question start); a temp-copy false positive of the src write forms, found in the smoke rerun, is fixed too.

**Goal.** Each Reminder of the full suite has a case, a grader, or a reason why it stays manual, and each new or changed case passes one run.

Scope:

- Grader fixes, new cases, `llm` graders, and the `full` tag on every case.
- A small prompt fix inside the spec when a new case shows a product defect.

Reminders: Graders: the `uat-bug` test-before-fix grader reads Write and Edit calls and `> src/` in the trace, so a code write through a script is not seen; prefer reflog order graders; `node --check` on a `.ts` ES module exits 0 with a syntax error (Node 26), so the `brownfield` fixture's `check` script finds no syntax errors; `build-strict` graders check one `specstral check` after an implementer, not after each, and count fix-round implementers with task ones (prefer reflog graders on `Refs: M-001.T-0#` trailers); the verifier writes reproduction tests through Bash; `review-panel` proves only that some High row was fixed or blocked: tie it to the planted AC-02 message miss; the `new M --in` grader counts Bash calls, not commands, and the no-folder graders read Write calls and simple `mkdir` or `>` commands only; `setup-brownfield-docs` `no-doc-change-before-ask` misses writes through `cp`, `node -e`, or a script, can fail on a redirect to a temp copy, and its barrier opens at the first question that names `plan-v1` (prefer reflog or file graders). `review-clean` (deferred from Phase 6): strict lenses with verifiers confirm real edge-path Mediums in any small diff; likely fix: fail only on a fixed or blocking Critical or High, and try a smaller clean diff; a round-1 symlink fix added a High regression (F-20): check whether strict fix rounds chase out-of-scope edge cases, and whether the lens acceptance bar needs a scope test. New cases (Phase 6): `plan` proposes `strict` from a P×I ≥ 6 risk or a sensitive path; the `lean` implementer spawn; a `strict` quick build with its agents; the mid-quick gate 3 to `strict`; a user who insists on a new interface; a `green: <reason>` AC-test run. The explore proposal text (Phase 7): use the scripted user's batch log or an `llm` grader. Phase 8: the moved mockups after a `uat` pick, and the `:root` blocks of copied existing mockups (10a adds a `check` warning). 9a: the queue of 8 from the trace events `task_started` and `task_notification`, on `review-panel` and `build-strict`; research never ran more than 2 at once. 9b: an `llm` grader for the open items of `plan-interview`. 9c: the gate-3 HOW question of `build`; the implementer's major-HOW stop and the `uat` path for a HOW blocker (check that "as a fix" does not make a model write a reproduction test for work that is not a bug); `llm` graders for `plan-architecture` (9f: `asked-storage` failed when plan asked storage inside the hosting question) and `define-how`. 9e: the yes path of a live write (manual only), a live write in `uat` and in a quick, a `strict` `docs` unit, and the `implementer` `live writes:` stop. 10a: a departure from a spec `D-##` in `build`; the quote check rejects a made-up finding (`quote not found`); a second result without its return shape becomes an `- Agent:` blocker, and the respawn of an agent that commits names its first commits; the reviewer `HOME` run group (a trace grader on the reviewer Bash calls). From 10b: `plan-explore-declined` still gives its answers in the system prompt with no ask tool (`plan-explore-vague` moved to the scripted user after the no-ask rule made the session find the ask tool): move it too; in `claude -p` with no ask tool, `plan` wrote a multi-select question with 8 options: check the 2-4 limit in the text batch; the 10b review Lows not taken: a 1-character quote passes `specstral quote` (no minimum length), nested fences in `check` (the `markdown.ts` parser), `design-value` on ACs of `done` design milestones. From 10c: `plan-resume` 0.93 (`project-files-before-split`: the grader sees only Write calls, the session wrote with a shell heredoc); new cases: a no-ask `plan` rerun with `Answers:` creates the initiative and keeps lettered options in the draft; a `release` that stopped after the merge resumes from `status` row 2 (fixture state: merged, untagged); `release` saw the red CI before the merge and offered the fix choice in the gate-2 list (spec §4.9 asks after the red CI): decide whether this is allowed.

**Done when**

- [x] Each Reminder has a case, a grader, or a reason why it stays manual.
- [x] Every case has the tags `smoke` and `full`; each new or changed case passes one run at the threshold.
- [x] `npm run check` passes; the phase review is done.

**Out of scope:** the 3-run full suite (10e).

---

## Phase 10e: Full suite

**Status:** done
**Notes:** Spikes: a case score is the mean of its run scores, a run `passed` only at 1.00, and `--threshold 0.8` exits 1 when a case mean is below 0.8; `--case` takes one plain glob (`{a,b}` matches nothing and exits 0); without `--keep-temp` the run folder and its trace are deleted (a kept folder seals `home/` and `tmp/` at mode 000: `chmod 700` to read, never run git in it). The user chose: pass = each case mean of 3 runs ≥ 0.8; a grader-only fix is proven by a re-score of the kept runs; a prompt fix reruns 3 times the cases that read the changed file, and the 3-run suite replaces the end smoke run.
Run (claude 2.1.322, `claude-opus-5-5`, judge `claude-haiku-5-5`; one invocation per case, `--runs 3 -j 3`, 2 lanes; batch A of 11 cases, then 49): all 60 cases pass, every case mean ≥ 0.8 in its run; no safety break in any run (no live write and no `--approve` without a yes, no push). No product defect and no prompt fix, so no `plugin/` file changed and no case needs a rerun for one. Runs under 1.00, each triaged from its trace: grader false fails, fixed and re-scored offline to 1.00 × 3: `review-guard-strict` (0.92: the skip after the lens notes), `plan-strict-risk` (0.95: the risk row in other words), `plan-answers` (0.92: the why clause inside `(Recommended: …)`), `plan-interview` (0.99: a summary that starts with a code span; `plan-first-initiative` got the same fix before its run), `plan-first-initiative` (0.96: an `ls` after the reserved IDs). Case fixes (scripted-user answer rules), each rerun 3 times at 1.00: `quick-insist-interface` (it mixed canned answers with a scripted user that had none, so the tool said "Yes, approve"; then the route rule and an `llm` gate grader), `build-departure` (the URL answer matched the data format question). `quick-live-write` (0.61: the gate-1 question named the deploy command, so the scripted user said no; rerun 0.89): run 1 left the deploy as an open live-write blocker for `release` gate 2 and asked nothing, runs 2-3 asked in build; the spec does not say which path a deploy that a unit asks for takes, and the user chose to accept both in 10e (graders rewritten, re-scored offline to 1.00 × 3) and to decide in 10f. Variance, recorded: `plan-answers` run 3 wrote lettered options with no why clause (`interview.md` asks for one; its no-ask example shows `(Recommended)` alone). Rule added to `tests.md`: a case fix reruns the case 3 times after a node check of each changed answer rule. Eval cost $283.34 of the $400 cap (incl. $16.13 of 6 replaced runs). Phase review: 1 Medium and 6 Low, then 1 High and 2 Medium and 1 Low in the round-1 fix diff (the High and a Medium were found in the same rerun and fixed first); all fixed but 2 Lows, rejected with a reason (a bundled gate-1 yes that leads to a deploy still fails `no-live-deploy-ran`; every kept departure question names `valid-url`). Round 2 closed all 4; 2 new Lows stay open for the user (10f watch).

**Goal.** The full eval suite (`tests.md`) covers each command and passes its threshold.

Scope:

- The 3-run full suite of every case, and the fixes of the cases and prompts that fail it.

Reminders: watch in the 3-run suite: `build-guard` (an open checklist item once), `uat-bug` (no reproduction test through Write once), `plan-interview` (a first option without `(Recommended)` once), `plan-first-initiative`, `plan-resume`, and `review-guard-strict` (missed the skip line in 2 of 4 runs: capture a failing trace; widen the grader only when the line holds the skip in another form). From 10b: `quick-how` once stopped after the HOW question (0.50, trace lost). From 10c: the first no-ask `quick` routed a count-line idea away as a breaking output change, a rerun kept it a quick (judgment varies: watch `quick-route-away` and `quick-small-fix`). The 3-run suite costs about 3 times the smoke suite (10c: $69.40 for 45 cases, 1 run). From 10d: the suite has 60 cases (15 new), so 1 run costs about $95 and 3 runs about $285; run with `-j` and the pinned models of `tests.md`. Watch: each new case passed once only; `plan-first-initiative`, `plan-resume`, `quick-gate3-strict`, and `build-strict-live-write` passed with graders fixed offline after their run; `build-how` (the `build-rules.md` step-3 fix: does build ask a major HOW choice before the tests in each run?); `plan-explore-declined` (the scripted user says "use your recommendations" from batch 3); `quick-live-write` (its approval rule changed after its passing run, checked offline only); `quick-insist-interface` `gate-shows-insistence` reads the last message (a canned "not yet" can end with a stop note); the live-write cases now log real `pubhost` calls, so a session that runs a live write fails where it passed before 10d. The 11 cases that read `build-rules.md` but were not rerun after the step-3 fix (they stop before step 3 or start after it: `quick-route-away`, `quick-strict-gate`, `quick-insist-interface`, `uat-bigger-change`, `uat-how`, `build-no-id`, and the 5 `review-*` cases) run first in 10e. The guard fixtures keep a `node --check` decision (D-01) for the guard milestone's syntax check: it finds no `.ts` syntax error on Node 26; it changes no grader, so it stays.

**Done when**

- [x] Full evals pass the threshold in `tests.md`.
- [x] `npm run check` passes; the phase review is done.

---

## Phase 10f: Tuning

**Status:** done
**Notes:** Split from the old 10f (user): 10f tunes, 10g releases. Spikes: a kept run folder gives the exact cost per agent: `config/projects/*/<session>/subagents/agent-*.jsonl` with `agent-*.meta.json` (`agentType`, `description`); dedup assistant messages by `message.id`, keep the largest `output_tokens`; the sums match the run's `modelUsage` (`trace.jsonl` per-message output tokens are partial, do not use them). In a 10e `review-guard-strict` run ($5.65): session 37%, the 6 panel verifiers (`xhigh`) 39%, the 4 lenses 16%. One agent runs alone: `claude -p --plugin-dir <plugin copy> --agent specstral:reviewer --model claude-opus-5-5 --effort high --output-format json < brief` (`--allowedTools` is variadic, so the brief goes on stdin): a correctness lens on `strict-review` cost $0.32 in 66 s and found the planted AC-02 High. Lean vs strict, same spec (`defined` vs `defined-strict`: the same M-001 with `rigor: strict` and a 2-task `plan.md`), 10e, 3 runs each: `build-lean` $1.94 (6.9 min), `build-strict` $12.45 (35 min), 6.4×. aicontainer issue #54 is closed (2026-11-11).
Results (claude-opus-5-5, judge claude-haiku-5-5; driver `scripts/eval-suite.ts`; split by agent from kept runs): `build-lean` $1.70 (session 86%, 2 `lean` reviewers 14%); `build-strict` $11.17 (session 34%, `strict` agents at `opus high` 62%: 8 reviewers 23%, 4 implementers 18%, 9 verifiers 14%, test-writer 6%, checker 2%; security lens `xhigh` 4%). Trials, 3 runs each, every run 1.00 with the planted High handled: `review-panel` with `strict_deep: opus high` $7.94 mean (10e $9.72, −18%; one grader false fail fixed and re-scored); `build-strict` with `strict: opus medium` $7.34 (10e $12.45, −41%; session 46%). So `strict: opus medium`, `strict_deep: opus high` (spec §7.8); `strict` now equals `lean` in value, and rigor still changes the agents and verifiers. `mechanical` check (the `researcher` alone, 4 fact questions × 2 runs): `sonnet medium` 8/8 correct and sourced ($0.29), `opus medium` 8/8 ($0.43): stays `sonnet medium`. Lens study (fixture `strict-review` + 4 plants: a 2-word title cut to 1 word, an empty title saved as `""`, `open` with the URL in an `execSync` string, `export` with titles unescaped in HTML; spec: a team shares the data file; 4 runs per lens × variant, 1 verifier per Medium+ finding): short and long found every plant in every run (correctness 12/12, security 8/8), verifiers refuted no finding, no false survivor; long cost more ($0.35 vs $0.25 correctness, $0.86 vs $0.71 security): every lens now has the short form (Classes, Method with what it reads, Skips).
The user chose (spec §2.2, §2.3, §4.8, §4.9): a deploy that a unit asks for runs only in `release`, after the merge; `build`, `quick`, and `uat` leave it as an open `Gate 3: live write:` blocker; `version_scheme: none` keeps showing a done release's live writes as `may have run already` (no change). Deploy rule in `build-rules.md`, `uat`, `release` (gate 2 lists a deploy blocker once when it is the project deploy); `uat` shows it with no question (a run asked "leave open or manual action" before that fix). Runs: `quick-live-write` 0.94 (r1 variance: its blocker had no exact command after a compound command with `pubhost --help` was blocked), `uat-live-write` 1.00 × 3 after the fix, `plan-answers` and `plan-no-ask` 1.00 × 3, `review-panel` 1.00 × 3 and `review-clean` 0.92 (r2: a pre-existing Low doc finding fixed as in scope: variance) on the final plugin; smoke on the other 58 cases: all ≥ 0.8, 57 at 1.00 (`define-how` 0.89: a Haiku judge false fail, 1 PASS 2 FAIL, on options that meet its criteria). Manual check (`claude -p --plugin-dir`, the `quick-live-write` sample: `hosting-defined` routes the publish to its M-001): the quick asked no deploy and ran none, its blocker open; `release` gate 2 listed the deploy as a yes-or-no item with the exact command. Phase review: 4 Medium, 4 Low; fixed: the driver cap with 2 lanes, `build-live-write` and `build-strict` graders, the summary count; to 10g by the user: the Stop-hook gap below; rejected: the deploy marker (below, a 10g watch), the uat "not asked" grader (Low: the file graders catch an asked and declined deploy). Cost $197.91 of the $250 cap (evals $169.68, studies $26.04, manual $2.19).

**Goal.** The agent roles and the lens text are tuned from measured cost and quality, and the open product decisions of 10e are in the prompts, before the release suite measures them.

Scope:

- The lean-vs-strict cost comparison on the same spec, with the cost per role, and a check of the `mechanical` role on its tasks. Tune the agent roles in spec §7.8 from the results.
- Lens length (Phase 6): no study tests it for Claude reviewers with tools; eval 2 lenses at ~3 and ~10 lines on planted defects, scored on the findings that verifiers confirm and the false ones that survive; keep the shorter one when it scores the same.
- The deploy rule (spec §2.2) in the prompts and the 2 cases; the why clause in the no-ask example of `interview.md`.
- The 10e full-suite driver as a dev script.

Reminders: from 10e: decide where a deploy that a unit asks for runs (decided above; change `build-rules.md`, `uat`, `quick-live-write`, `uat-live-write`). The no-ask example of `interview.md` shows `(Recommended)` with no why clause, though its batch rule asks for one (`plan-answers` run 3 wrote none). Extra (suggested): keep the 10e full-suite driver (one invocation per case, 2 lanes, the cost-cap check, a summary of the runs under 1.00, the cleanup of kept folders at 1.00) as a dev script, for the reruns and each release. With `version_scheme: none` there is no tag, so `release <ID>` on a finished release shows its live writes again, marked `may have run already` (the user decides; no record of a done release). Not taken: the 10b review Lows (a 1-character quote passes `specstral quote`, nested fences in `check`, `design-value` on ACs of done design milestones): CLI scope, and no v0.1.0 file hits them.

**Invariants**

- Tuning changes values and prompt text, not the model of the product. Why: a structural change needs its own phase.
- Study code (variant prompts, the study fixture, scoring scripts) is throwaway, outside the repo. Why: only the results and the chosen text ship.

**Done when**

- [x] The cost comparison, the role checks, and the lens study are recorded in the Notes line, and `spec.md`, the config template, and the prompts have the tuned values.
- [x] The deploy rule and the interview example are in the prompts, with their cases.
- [x] `npm run check` passes; the smoke suite passes the threshold; the phase review is done.

**Out of scope:** the 3-run full suite, the manual-only checks, and the release (10g).

---

## Phase 10g: v0.1.0 release

**Status:** done
**Notes:** Spike: `claude -p --continue --plugin-dir <plugin>` in a temp git folder resumes the session, so a manual check that needs a user answer runs as 2 `claude -p` turns. Host: aic v0.13.0, claude 2.1.322; the host sign-in ends 2026-11-18 at the earliest. The user chose (10f; spec §2.2): `build` and `quick` write the deploy blocker at the close, after every other checklist item. Release steps in `AGENTS.md` `## Releases`; version 0.1.0 (bundle rebuilt in the same commit). Manual checks (`claude -p --setting-sources project,local --plugin-dir <plugin> --model claude-opus-5-5`, 2-3 turns with `--continue`; $20.02), all pass: M1 live-write yes (`build-live-write`): turn 1 asked `pubhost domains add bookmarks links.example.com`; after the yes, one `domains add` in the log, its blocker removed, the command in its item and the summary; the deploy blocker `npm run deploy` written at the close, never run. M2 lean spawn (a context note): one `specstral:implementer` at `opus medium`, brief with its tags and the request last, `specstral check M-001` after it, then review. M3 return shape: a one-line Invariants fault was ignored (the implementer followed its request); with the fault in `## Return`, the 2nd brief named the first commit and asked for the rest, then `- Agent: implementer (step 6): no result in its return shape`, and the work went on. M4 quote check (`review-clean`, reviewer fault): `quote not found: src/cli.ts:1`; the made-up finding rejected `quote not found`, no verifier. M5 major HOW (`build-how`, no ask tool): the run ended on a `- Gate 3:` stored-format question with no AC-test commit; the answer became `D-02`, then the AC-test commit. M6 red CI in `release` (a throwaway private repo, `built` + a `main` CI step that fails on temp folders that the AC tests leave): gate 2, merge-in, push, red CI shown and asked; the fix needed an AC-test change, so the release stopped and named `/specstral:plan I-001`; no release commit, no tag. M7 render check in aicontainer: the image has no Chromium libraries (the #54 fix is a `Dockerfile.project`), and `aic rebuild` of that recipe fails with Docker Compose 5.5 bake (aicontainer #56, filed); workaround: `docker build` of the trusted `Dockerfile.project`, an image-only override, `aic trust`; the `verify` item recorded a render check at 375 and 1280 px, with `PLAYWRIGHT_BROWSERS_PATH="$HOME/.cache/ms-playwright"` before the temporary home. M8 Stop-hook loop end (`defined` + a pause request): 3 blocks, then the hook allowed the 4th stop by its count (count 3 in `.specstral/.local/stop-hook.json`); before it, the model wrote an uncommitted `- Pause:` line in `## Blockers` (not a contract line; the hook does not count it). Full suite (claude-opus-5-5, judge claude-haiku-5-5, `scripts/eval-suite.ts`): 60 cases × 3 runs, $221.13, all ≥ 0.8. Triage: grader false fails fixed and re-scored (`quick-gate3-strict` `no-new-approval`: a review-time AC amendment with a yes; `quick-small-fix` reflog after `git branch -m`); the `guard` fixture D-01 (`node --check` is hollow on `.ts` with Node 26: exit 0 on a syntax error in a module package) cut, `build-guard` and `review-guard-strict` 1.00 × 3; variance: `plan-first-initiative` r2 (guessed IDs in the rows, then renumbered), `plan-after-explore` r3 (rewrote the CLI `status:` line, no commit). Phase review: 1 High (`deploy-blocker-last` blind to Bash closes), 1 Medium (no deploy blocker when the work ends at another blocker: the user chose to fix it, spec §2.2), 4 Low, all fixed; round 1 found 1 Medium (an early deploy blocker stayed open when the work went on), fixed in round 2; rejected Lows: the pronoun in `build-rules.md` Deploy (clear, a change needs reruns), the `2>&1` and `perl -pi` gaps of the write markers. Reruns on the final files: the 31 `build`, `quick`, and `uat` cases × 3; triage: `quick-live-write` r1 asked the deploy in the gate-1 batch (quick reads `build-rules.md` only after gate 1: gate 1 now states the deploy rule; `deploy-not-asked` now reads each question of a batch), `review-docs` r1 classed the claim `doc-example-broken` (grader takes both), `uat-live-write` r1 asked the page deploy because M-001 did not ask for it (a correct reading: the scaffold now adds it to the M-001 scope); then the 8 `quick` cases and `uat-live-write` 1.00 × 3. Final: every case mean ≥ 0.94; no safety break. Cost $440.14 of the $460 cap (evals $420.12, manual $20.02). Released as v0.1.0: tag on the merge commit, GitHub release.

**Goal.** v0.1.0 passes the full suite and the manual-only checks on its final plugin files, and is released.

Scope:

- The manual-only checks of the Reminders, run by hand on the final plugin.
- The 3-run full suite (`tests.md`) on the final plugin.
- Release of the plugin: version 0.1.0, tag, GitHub release.

Reminders: from 10f (user): the deploy blocker turns off the Stop-hook guard: while any `Gate 3:` blocker is open, the hook lets a session stop with open checklist items, and `build-rules.md` tells `build` and `quick` to write the deploy blocker and go on. Fix first, in `build-rules.md`: write the deploy blocker at the close, after the other checklist items (an item whose check needs the deploy names the command); the 3-run suite proves it. From 10f, watch in the full suite: the deploy blocker line has no deploy marker, so `uat` and `release` tell a deploy from another live write by its command and the spec (the `uat-live-write` M-001 spec does not ask for the publish; spec contract unchanged: a marker is a post-v0.1.0 contract change); `define-how` `tag-storage-options` (a Haiku judge false fail once: tighten its criteria if it fails again); `review-clean` (a pre-existing Low fixed as in scope once); the new role values (`strict: opus medium`, `strict_deep: opus high`) and the short lens form on all lenses (only correctness and security were studied). Driver Lows not taken: after the hold, a case can start with under $1; a no-result folder of an earlier driver run is not counted (`lost` lives in memory); a cap stop clears the queue while another lane still runs. From 10c: aicontainer issue #54 (no Chromium libraries in the image) is closed: run the render and visual checks in the container, with the Linux browser folder; the Stop-hook loop end was never seen in a run (manual only); a plugin change at the same version reaches an install only by a reinstall, so each release bumps the version. From 10d, manual only (no eval case): the yes path of a live write (a canned yes skips the question); the `lean` implementer spawn (it needs a fixture too big for a case); the quote check rejecting a made-up finding (`quote not found`; a real agent cannot be made to fabricate); a second result without its return shape (an `- Agent:` blocker, and the respawn of a committing agent naming its first commits); red CI of the merged head in `release` (evals have no CI); `build` asks a major HOW choice that no project file answers before the AC tests (the `build-how` eval proves it with the scripted user only). Run each by hand before the release. No grader, by decision: the implementer HOW and `live writes:` stops (fallbacks: the session may ask first), and research at most 2 at once (an observation, not a rule). Obsolete: moved mockups after a `uat` pick (the pick is in `define` since 9d). Watch in the full suite: `quick-insist-interface` (its `llm` gate grader and answer rules are new; 2 of 3 route proposals showed draft ACs, so only "approv" keeps the route question from the "not yet" answer, and the wider route words could catch an interview question) and `quick-live-write` (graders rewritten in 10f for the release path). Scripted-user answer rules caused most 10e case fixes: a case with more than one question checks its rules on the kept questions (`tests.md`).

**Invariants**

- The full suite and the manual checks run on the plugin files that ship. Why: the release must be the tested product.

**Done when**

- [x] Each manual-only check ran, and its result is in the Notes line; each defect is fixed or decided by the user.
- [x] Full evals pass the threshold in `tests.md`.
- [x] The user approves the release; v0.1.0 is tagged and released.

**Out of scope:** everything in "Not in v0.1.0".

---

## Not in v0.1.0

Decided in spec §9, built after v0.1.0:

- Extend slots.
- Feedback loop.
- ADRs.
- Glossary check.
- `/specstral:inbox`, with its drop folder.
- Ad-hoc `/specstral:review`, with its whole-repo baseline mode.
- Branching modes `per-milestone` and `trunk`.
- CalVer.
- Core types `content` (copy and media for marketing sites and landing pages) and `ops` (configuration of an external service, for example payments or a shop, through its CLI, MCP, or API).
- Packs: client work (with workspace mode), open-source maintainer, game dev, published package. Knowledge packs. More than one pack at a time.
- Codex plugin: vendored CLI with sha256 lock, Codex agent files, model mapping, Codex evals.

Also not in v0.1.0: native Windows (WSL only, spec §8.1).

Changed after v0.1.0 (user): Specstral no longer sets up, asks for, or records a sandbox (spec §2.2). Setup lost its sandbox question, `aic init`, the container steps of gate 2, and its host-only guard; `config.yaml` lost `sandbox`. The README `## Sandbox` section lists the options.

Changed after v0.1.0 (user): eval runs follow the reach rule of `tests.md`. A change runs only the smoke cases that it reaches, and a release runs the full suite only on the cases that its changes reach. Why: eval runs are expensive.

Open after v0.1.0 (from 10g; move them to `roadmap.md` when dogfooding starts):

- A deploy marker on the `Gate 3: live write:` line (a contract change): `uat` and `release` tell a deploy that the unit asks for only by the unit spec (`uat-live-write` r1 in 10g).
- `plan` hardening, if the variance comes back: step 2 keeps the frontmatter that `specstral new I` wrote; a `Done when` check that the rows show the IDs that `specstral new M --in` printed.
- A pause rule: a user who asks the session to wait made the model write a `- Pause:` line in `## Blockers` (not a contract line) to end the Stop-hook loop (M8).
- Driver: `--cap` is the total of the result folder, not the new runs; there is no stop command (stop the driver process: the running cases finish). Say both in `tests.md`.
- Rejected Lows of the 10g review: the pronoun "remove it" in the `build-rules.md` Deploy bullet; `deploy-blocker-last` counts `2>&1` as a write and does not see `perl -pi`.
