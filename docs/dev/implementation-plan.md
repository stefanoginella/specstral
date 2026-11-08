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
| 10 | v0.1.0 release | Full evals, cost comparison, a manual end-to-end run, v0.1.0 release |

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

## Phase 10: v0.1.0 release

**Status:** todo
**Notes:** –

**Goal.** v0.1.0 is measured, tried end to end, and released.

Scope:

- The full eval suite (`tests.md`).
- The lean-vs-strict cost comparison on the same fixture, and a check of the `mechanical` role on its tasks. Tune the agent roles in spec §7.8 from the results.
- A prompt audit of all plugin prompts against spec §2.5 and the current model's prompting guide.
- A manual end-to-end run of one initiative on a sample project, with UAT.
- User docs (README: install, prerequisites, safety, commands). Release of the plugin.

Reminders: on the default branch, status row 7 names the first unmerged branch by name (`i-002-…`), also while a `done` quick waits on its `q-###-` branch; consider preferring a branch whose unit is ready to release (spec §8.4). `release` stops when CI is red on the merged head before the release commit, but a `done` quick or milestone has no way back to `building` (spec §3.4): decide the fix path in the spec (Phase 3 review). In the manual end-to-end run, check that a long `build` or `quick` re-reads `build-rules.md` after a compaction (the skills keep only a pointer to it). The `uat-bug` test-before-fix grader reads Write and Edit calls and `> src/` in the trace; a code write through a script is not seen. Prefer reflog order graders in the full suite. Phase 4 open items: with this repo on GitHub, test the plugin install from a private git marketplace inside aicontainer, and add `gh auth setup-git` to the setup container steps if the clone fails; test branch protection on a throwaway GitHub repo (untested in Phase 4). In the Phase 4 manual run, a setup rerun committed the repair before it asked what to change; check that a rerun waits for the answer. `node --check` on a `.ts` ES module exits 0 with a syntax error (Node 26), so the `brownfield` fixture's `check` script finds no syntax errors. CI (Phase 5): `actions/checkout@v4` and `actions/setup-node@v4` run on a deprecated Node 20 runtime (a CI annotation); move to the next major, and pin actions by commit SHA before the repo goes public. In the Phase 5 manual run, `build` refused an AC-test edit by its rules before the hook ran; the hook deny was seen only when the prompt asked for one edit: check in the end-to-end run that a denied edit ends in a `Gate 3:` blocker. The hook compares the path from `realpathSync.native`; a non-ASCII name stored as NFD on disk can differ from the NFC name git lists (rare; the tamper check is the backstop). Lens length (Phase 6): no study tests it for Claude reviewers with tools; eval 2 lenses at ~3 and ~10 lines on planted defects, scored on the findings that verifiers confirm and the false ones that survive; keep the shorter one when it scores the same. Phase 6 open items: add full-suite cases for what the strict smoke cases do not cover: `plan` proposes `strict` from a P×I ≥ 6 risk or a sensitive path; the `lean` implementer spawn; a `strict` quick build with its agents; the mid-quick gate 3 to `strict` (a `D-##`, no new approval); a user who insists on a new interface; a `green: <reason>` AC-test run. `build-strict` graders check one `specstral check` after an implementer, not after each, and count fix-round implementers with task ones; prefer reflog graders on `Refs: M-001.T-0#` trailers. The verifier writes reproduction tests through Bash (no Write tool, to stay read-only in the tree). `review-panel` proves only that some High row was fixed or blocked (9 `xhigh` verifier spawns in the Phase 6 run): tie the grader to the planted AC-02 message miss. `review-clean` (deferred from Phase 6): strict lenses with verifiers confirm real edge-path Mediums in any small diff (empty env var, symlinked data file, file mode, data shape, AC edge tests), and each run finds new ones. Likely fix: the grader fails only on a fixed or blocking Critical or High; also try a smaller clean diff. In the same run, a round-1 symlink fix added a High regression (F-20, blocker): check whether strict fix rounds chase out-of-scope edge cases, and whether the lens acceptance bar needs a scope test. Phase 7 open items: the explore proposal text (readiness table, skip choice) has no eval: with canned answers the model acts at once; try a recorded `history_file` case or an `llm` grader in the full suite. The explore signal is the spec §4.5 example (2+ `unknown` rows or 2+ open directions after one batch): tune it from the end-to-end run. In the end-to-end run, check that `plan` on an explore branch asks only about the rows that are not `stated`. Phase 8 open items: `specstral check` could enforce two design rules that are prose only today: no token value (hex, px) in `design.md`, and the `:root` block of each current mockup equal to the token file. Add full-suite graders for the moved mockups after a `uat` pick and for the `:root` blocks of copied existing mockups. The render and visual checks never run in the eval sandbox (no browser, no design-tool MCP): check them in the end-to-end run, with a `strict` UI unit too (the session runs the visual check; one implementer fixes the deviations). In the Phase 8 manual run, the Agent tool ran a reviewer in the background although the call set `run_in_background: false` (the session waited by polling): check the Claude Code adapter note of `references/agents.md` (Phase 9a: background spawns) in the prompt audit. The mockups used real public URLs, although `design.md` asks for invented content. Phase 9a open items: no grader checks the queue of 8; add a full-suite check from the trace events `task_started` and `task_notification` (the most agents at once), on `review-panel` and `build-strict`. In the smoke run, `build-guard` once ended with an open checklist item and `uat-bug` once wrote no reproduction test through Write; both passed on a rerun: watch them in the 3-run full suite. The `new M --in` grader counts Bash calls, not commands; the no-folder graders read Write calls and simple `mkdir` or `>` Bash commands only. In the end-to-end run, check that the Stop hook count (it resets on each agent restart) still ends a loop of continuations. Phase 9b: in the end-to-end run, check the deep interview: the number of batches, the research waves and their cost, and what a `/clear` and a rerun lose. The scripted eval user (`scripts/eval-tools/`) logs each question batch: use it for the Phase 7 explore-proposal item. Phase 9b open items: the open-item graders of `plan-interview` are word-based; add an `llm` grader in the full suite: the summary gives each open item of the input its result. In the first smoke run, `plan-interview` once logged a batch whose first option had no `(Recommended)` (trace not kept): watch it in the 3-run full suite. In the manual run, a multi-select question had no recommended option; decide in the prompt audit whether one needs it. A researcher spawn once left out `run_in_background` (the agents still ran in the background): check it with the Phase 8 adapter-note item. No run used more than 2 researchers at once, so the queue of 8 is untested for research. Review Lows left: skills write `/specstral:` (Claude Code syntax) in core text (prompt audit, Codex port); the `renderTemplate` empty-placeholder pass does not handle CRLF templates or two adjacent empty placeholders (no template has them). From Phase 9c: the gate-3 HOW question of `build` (a new major HOW choice, spec §4.7) has no smoke case; add a full-suite case. A gate-3 amendment that changes no AC still needs a new AC-test commit to reach `done` (spec §3.4); decide whether a decision-only amendment needs one. A quick asks no major HOW choices, and its `## Decisions` from before gate 1 are outside the approval hash; check both in the prompt audit. Phase 9c open items: no eval covers the implementer's major-HOW stop or the `uat` path for a HOW blocker (the answer as a `D-##`, then the waiting work "as a fix"); add full-suite cases, and check that "as a fix" does not make a model write a reproduction test for work that is not a bug. The gate-1 mark of a `D-##` taken from "use your recommendations for the rest" is not stored in the draft, so a `define` rerun after a stop cannot show it; decide in the prompt audit whether the row records it. In the first manual run (`claude -p`, no ask tool), `plan` took every recommended option itself and said so only in the summary; decide in the prompt audit whether a session without a way to ask stops instead. The `plan-architecture` and `define-how` graders are word-based; add `llm` graders in the full suite (each topic asked or `None` with a reason; the HOW question is about the stored format). From Phase 9d: the prompt lint passed a `references/design.md` that 2 scripted edits had cut at an inline section name (no `## Done when`, dangling `## UAT` references); add a lint rule for a reference to a `## <Section>` of a plugin file that does not exist, and for a line with an odd count of backticks. Phase 9d open items: the define drafts downloaded the pinned font from a font CDN to embed it; check in the prompt audit that a session asks before a network fetch for a mockup. A define AC named a pixel width (390px); check whether ACs keep values out. The design-tool save step (pen.dev keeps edits in the editor) stopped `build` and `uat` once each in the manual run: check in the end-to-end run whether a save request in the first message saves a turn. Watch `plan-first-initiative` (guard-first and feature-second graders) and `plan-resume` (no project-file Write before the split) in the 3-run full suite. From Phase 9e: `review-guard-strict` missed the `- [x] review (skipped: … test quality …)` line in 2 of 4 runs, and the traces were not kept: capture a failing run in the full suite, and widen the grader only when the line holds the skip in another form. A `strict` `guard` re-review uses the set `combined` (spec §5.4), so it runs test quality: in one run it raised a test quality finding and a fix round added a test file to the guard unit; decide whether a guard re-review drops test quality. A `- Gate 3: live write:` blocker that stays open on a `uat: no` unit or a quick has no yes or no path after the session ends (`uat` refuses `uat: no`; `release` offers accept, backlog, or stop): decide the path in spec §4.8. In the Phase 9e manual run, an empty `## Blockers` heading stayed in `report.md` after the last blocker left (spec §2.4): check the close routine in the prompt audit. Phase 9e open items: full-suite cases for the yes path of a live write (manual only), a live write in `uat` and in a quick, a `strict` `docs` unit (1 reviewer per lens), and the `implementer` `live writes:` stop. The host's auto mode can refuse a live write after the user's yes; the session kept the blocker and offered `!` or a permission rule: check the wording in the end-to-end run. From the pre-Phase-10 review (2026-11-08), decided with the user; add each rule to `spec.md` first. Interview: the recommended option says why, in one clause (a fact with its source, or `judgment: <reason>`) (spec §4.3). Review (spec §5.1, §5.3): each `file:line` piece of evidence comes with a short exact quote, and the session finds the quote in the file before dedup and rejects a finding whose quote is not there (an open issue of the Cloudflare `security-audit-skill` shows made-up findings that cite a real file and line); a security finding states its threat model (the attacker, the boundary it crosses, the broken assumption); each lens returns one line of what it checked, so a failed lens and a clean lens differ; a lens that runs the project confirms that HOME is its temporary path before the run, else it runs nothing (an issue of the same skill: an agent wiped a real user profile). Agents (spec §2.5): a result without its return shape gets one more spawn, and a second failure is a blocker; in the prompt audit, find each prompt that asks the model to run a tool that code or CI could run (a published harness saw agents call a named scanner 0 times in a month). Check that `plan` and `define` follow the design split line of spec §3.3. README: `/security-review` and whole-repo security audit skills are optional tools that the user runs by hand; Specstral does not call them, because its security lens does the same job per diff. In v0.1.0, a brownfield baseline review is such an audit, with its report given to `plan` as input (data). From Phase 9f: decide from the end-to-end run whether `design.md` (many surfaces) and `testing.md` (per-area test rules) need area files; the `check` table of base file → area folder takes a new row. After `build` copies an existing design into the milestone's design folder (spec §3.3), the original files are a second copy: decide whether `build` deletes them after the user's yes. Phase 9f open items: a deleted doc with a path over ~55 chars makes its `git show <hash>:<path>` body line pass the 72-char hook limit; decide a hook exemption for a `git show` line (spec §6.2). `plan-architecture` scored 0.95 in 2 runs: `asked-storage` failed when plan asked storage inside the hosting question (Supabase, D1, Firebase) and filled `## Data storage`; not run on `main` to rule out the 9f read line; make the grader an `llm` grader with the other word-based ones. The `setup-brownfield-docs` grader `no-doc-change-before-ask` misses writes through `cp`, `node -e`, or a script, can fail on a redirect to a temp copy (`> /tmp/docs/a.md`), and its barrier opens at the first question that names `plan-v1`; prefer reflog or file graders in the full suite. Review Lows not taken: `check` does not count a reference-style link to an area file (outside the §7.4 link contract), a double-backtick code span, or a link name that differs only in case on a case-insensitive file system; a dangling symlink under `.specstral/` crashes `check` (`allMarkdown`, older than 9f). When the only old docs are user docs and uncommitted docs, setup asks nothing, so an uncommitted doc is named only in the summary. In the manual run, setup kept a rewritten template top comment in `architecture.md` (the template says to remove the comments): check the close routine in the prompt audit. Not taken: a `check` rule that each finding location exists (locations change after fixes; the quote check runs at review time), and a cross-model validator (spec §9).

**Invariants**

- Tuning changes values, not the model of the product. Why: a structural change needs its own phase.

**Done when**

- [ ] Full evals pass the threshold in `tests.md`.
- [ ] The cost comparison is recorded in the Notes line, and `spec.md` has the tuned values.
- [ ] The user approves the release.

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
