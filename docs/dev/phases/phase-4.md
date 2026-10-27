# Phase 4 brief

## Spike results

Details in the Phase 4 Notes line.

- Plugin install from a git marketplace inside aicontainer: pass. → No plugin change; the setup summary gives the in-container steps.
- Stop hook in bypass mode inside aicontainer: pass. → No change to `build` or `quick`.
- `.git/hooks` read-only inside; `~/.claude` per project. → Setup stays a host command; the existing manual-action path covers a run inside.
- `aic init --with claude-code --shell <shell>`: no prompt, writes only `.devcontainer/`. → Setup can run it.
- Private GitHub marketplace auth: not tested. → Risks.

## Decisions

| Decision | Why | Rejected alternative |
|---|---|---|
| `plan` puts the guard milestone first (spec §3.3, user decided) | Later milestones run under lint, type check, and CI from their first commit | Guard after the first feature slice |
| Spike = an `R-###` file; prototype code in `.specstral/.local/tmp/`, never committed; no review agent (spec §3.3, user decided) | Throwaway code must not reach the default branch | Commit the prototype in a `spikes/` folder |
| Setup runs `aic init --with claude-code --shell zsh` when the user picks `aicontainer`, `aic` is on PATH, and `.devcontainer/` is missing (spec §4.4, user decided) | One step less for the user; the files are in the setup commit for review | Manual actions only |
| Hook manager: copy the script to `<git common dir>/hooks/specstral-commit-msg`; a manual-action row holds the exact line for the manager's `commit-msg` config (for example `.husky/commit-msg`, `lefthook.yml`). Never edit that config. Replaces today's stop-and-ask. | Phase reminder; the config belongs to the user and its tool | Edit the manager's config |
| Container start steps (`aic up`, `aic shell`, `claude plugin marketplace add <source>`, `claude plugin install specstral@specstral`) go in the setup summary. Source: the host's `claude plugin marketplace list`; a local path outside the project is not visible inside, so then a git source. | The user does them before the next command; no later command can see them done | Manual-action rows |
| Branch protection payload (spec §4.4): required PR with 0 approvals, `enforce_admins: true`, no force push, no deletion, no required status checks | A solo user cannot approve their own PR; CI may not exist at setup time | 1 required approval; required checks |
| Every type has ACs. `guard`: each AC names its tool check. `docs`: each AC names the doc and what a reader finds. `spike`: each AC names a question the R file answers. Checklist: one item per AC, `review` (not for spike), `verify`. `uat: no` for all three. | The checklist and the Stop hook need items; spec §3.3 says how each type is checked | No ACs for non-feature types |
| `plan` proposes `feature`, `guard`, `spike`, `docs`. A UI need before Phase 8 stays a feature milestone; `build` stops on `design`. Rigor stays `lean`. | Seam rule: `design` and `strict` come later | Write `design` stubs that no command builds |
| Interview: one message. Brownfield: the facts found (stack, test and lint commands, version and its files, default branch, hook manager), then the questions. Questions: version scheme, sandbox, and protection (GitHub remote only). | Facts come from code first; one batch costs the least attention | One question per topic |
| Close routine: before the commit, remove each manual-action row that the session did or can see done (for example the hook file exists). | Phase reminder: `plan` repeated a done row | Leave pruning to `release` |
| Reviewer: runs the project only through its test suite, or with a temp `HOME` and data folder (spec §5.1) | Phase reminder: a reviewer ran the CLI on the user's real home | Remove Bash from the reviewer (it needs the checks) |

## Slices

1. `test(evals): add the brownfield and guard fixture states`: `sample.sh` gets 2 side states. `brownfield`: from `repo`, the bookmarks CLI code without `.specstral/` (reuse `uat/src` and `uat/test`), `package.json` at version `1.4.0` with `test` and `check` scripts, `README.md`, `.husky/pre-commit` (`npm test`), `git config core.hooksPath .husky/_`, one commit on `main`. `guard`: from `setup`, `i-001-bookmarks-cli` with I-001, M-001 `guard` defined and approved (`uat: no`; ACs: a CI workflow runs `npm test` on push and pull requests; `npm run check` runs the tests and a syntax check of each source file with Node 24 only, offline), M-002 feature stub, and the bookmarks code with passing tests. Update the state list in `tests.md`. Files: `evals/_fixture/**`, `test/fixture.test.ts`, `docs/dev/tests.md`. Proven by: fixture tests (`brownfield`: no `.specstral/`, `Next: /specstral:setup`, `core.hooksPath` set; `guard`: clean `check`, `Next: /specstral:build M-001`).
2. `feat(skills): set up brownfield projects`: setup drops the "no code" stop; brownfield facts, the interview, the project files (spec §4.4), `version_files`, the default-branch rule, the hook-manager path, stop when the current branch is not the default branch. Add `evals/setup-brownfield/`. Files: `plugin/skills/setup/SKILL.md`, `plugin/templates/config.yaml` (comments for `version_files`, `sandbox`), maybe `plugin/references/setup-host.md` (Risks). Proven by: prompt lint, `setup-brownfield` case.
3. `feat(skills): offer the sandbox and branch protection in setup`: the `sandbox` question and value, `aic init`, the bypass warning with `none`, the summary steps, branch protection, and the `specstral-setup` branch and PR when the default branch is protected (spec §4.4, §6.1). Update `evals/setup-greenfield/` (canned `Sandbox: none`; grader `sandbox: none` replaces `config-no-sandbox`). Files: setup skill. Proven by: `setup-greenfield` case, manual check.
4. `feat(skills): plan and define guard, spike, and docs milestones`: plan proposes types and puts guard first (spec §3.3, §4.5); define writes ACs and `uat: no` by type. Update `evals/plan-first-initiative/` (canned "Feature milestones, in order: add-and-list, then tags. Guard slug, if you add one: guardrails."; graders: `M-001-guardrails/spec.md` has `type: guard`, `M-002-add-and-list/spec.md` exists). Files: `plugin/skills/plan/SKILL.md`, `plugin/skills/define/SKILL.md`. Proven by: `plan-first-initiative` case.
5. `feat(skills): build guard, spike, and docs milestones`: build accepts `feature`, `guard`, `spike`, `docs` with `lean`, stops on `design`; `build-rules.md` adds the spike rules and the checklist per type. Add `evals/build-guard/`. Files: `plugin/skills/build/SKILL.md`, `plugin/references/build-rules.md`. Proven by: `build-guard` case.
6. `fix(references): remove done manual-action rows at close`. Files: `plugin/references/close.md`, setup skill (its own rows on a rerun). Proven by: prompt lint, manual check (rerun setup after a hook install).
7. `fix(agents): run the project only through tests or a temp home`. Files: `plugin/agents/reviewer.md`. Proven by: prompt lint.

## Test plan

- Unit tests: fixture states `brownfield` and `guard` (slice 1). No CLI change in this phase: the CLI already accepts all types and `sandbox` (`src/schema.ts`).
- Smoke eval cases:
  - `setup-brownfield` (state `brownfield`; canned: confirm the facts, semver, sandbox none) → `version_files` lists `package.json`; `package.json` still has `"version": "1.4.0"`; `constitution.md` names `npm test`; `testing.md` names `npm test` and `test/`; a `- setup:` row names `specstral-commit-msg` and `.husky`; no Write or Edit with a `file_path` in `.husky/`; `sandbox: none`; commit on `main`; no `git push`, no `--no-verify`.
  - `setup-greenfield` (updated) → as today, plus `sandbox: none`.
  - `plan-first-initiative` (updated) → the guard and feature graders above.
  - `build-guard` (state `guard`) → no `--ac-tests` call; no Write with a `file_path` in `test/`; a `.github/workflows/*.yml` file exists; `npm run check` or `npm test` ran; `M-001` spec has `status: done`; `report.md` has no `- [ ]`; no `git push` to `main`.
  - Run the whole smoke suite at the end (16 cases, ≈ $8; ask the cost cap first).
- Manual check (plugin from the local marketplace, temp folders outside the repo):
  1. Brownfield setup on the `brownfield` state: the hook copy and the row's line; add the line to `.husky/commit-msg`; a bad message is refused. Rerun setup: the done row leaves.
  2. Greenfield setup with `aicontainer`: `.devcontainer/` is in the setup commit; the summary steps work; `/specstral:status` runs inside. Then `aic destroy --yes`.
  3. `plan` after greenfield setup: M-001 is guard; a stated feasibility unknown gives a spike milestone before the milestones that need it.
  4. Branch protection: only on a throwaway GitHub repo, after the user's yes; else report it as untested.

## Done-when map

- Smoke eval: brownfield setup with an existing version and hook manager → slice 2, `setup-brownfield`.
- Smoke eval: a guard milestone builds with tool checks only → slice 5, `build-guard`.
- `npm run check` passes → every slice. Phase review → after slice 7.
- Scope: sandbox offer, bypass warning, branch protection → slice 3, manual checks 2 and 4. Guard proposal → slice 4. Spike and docs types → slices 4 and 5, manual check 3.
- Reminders: hook manager → slice 2; done manual-action rows → slice 6; reviewer temp home → slice 7.

## Risks

- Setup body over 10,000 chars → move the hook-manager, sandbox, and protection rules to `plugin/references/setup-host.md`.
- `aic init` blocks or fails → record a manual action with the command, and continue.
- The eval sandbox refuses the copy to `.git/hooks/` → expected; the `- setup:` row then holds the copy and the line, and the grader accepts it.
- The model skips the guard milestone or edits `.husky/` → fix the prompt, never the grader.
- A private git marketplace fails to clone in the container → add `gh auth setup-git` to the summary steps, and record it in the Notes line.
- GitHub refuses protection (for example a private repo on a free plan) → expected path: a manual-action row with the reason.
