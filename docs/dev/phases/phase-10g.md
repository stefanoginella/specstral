# Phase 10g brief

## Spike results
- Multi-turn `claude -p`: in a temp git folder, `claude -p --plugin-dir <repo>/plugin "<turn 1>"`, then `claude -p --continue --plugin-dir <repo>/plugin "<turn 2>"` resumes the same session → manual checks that need a user answer run as 2 turns, no interactive session.
- Host facts: `aic` v0.13.0 (10c used 0.12.1); claude 2.1.322; the host sign-in ends 2026-11-18 at the earliest (CLI warning) → a risk for the long suite (Risks).

## Decisions
| Decision | Why | Rejected alternative |
|---|---|---|
| Stop-hook gap: the deploy blocker is written at the close, after every other checklist item; an item whose check needs the deploy names the exact command (user, 10f; spec §2.2 changed) | An open blocker lets the hook allow a stop (§8.5) | Hook code that skips deploy blockers: no deploy marker (a post-v0.1.0 contract) |
| `quick-live-write` gets 2 graders: `checklist-closed` and `deploy-blocker-last` (trace: no tool input writes the deploy blocker before one that writes `- [x] verify`) | The 3-run suite proves the fix | Final-state graders only: they passed with the gap |
| Version 0.1.0 and the bundle rebuild come before the manual checks and the suite | Invariant: the tested files ship | Bump at the end |
| Release steps go in `AGENTS.md` `## Releases` | 10c: a change at the same version reaches an install only by a reinstall | A new doc file |
| Release notes in the GitHub release body only | §8.3 names no changelog file | `CHANGELOG.md` (post-v0.1.0 extra) |
| The repo stays private; tag and release on it | §8.1: private first | Go public now |
| Manual checks run by `claude -p` (+ `--continue`) on scratch samples from the case scaffolds, `--model claude-opus-5-5` | Repeatable, trace kept (spike) | Interactive sessions by the user |
| Fault injection (M3, M4) through a scratch plugin copy with one added agent line | 10d: a real agent cannot be made to fail on cue | Wait for a natural failure |
| Lean spawn (M2) prompted by a context note | Proves the spawn mechanics; the fit judgment cannot be forced | A fixture that fills the context (cost, unreliable) |
| Stop-hook loop end (M8): one try; a model that continues at block 1 is a result; `test/stop-hook.test.ts` stays the proof | The model obeys the hook reason | Repeated tries |
| Render check in aicontainer (M7); the visual check stays host-only | #54 is closed; pen.dev runs on the host (10c) | Visual check in the container |
| Red CI (M6) on a throwaway private GitHub repo; ask the user before create and before delete | Evals have no CI; 10c's 403 was branch protection only | A public repo |
| Driver Lows not taken; on a driver restart, lower `--cap` by the cost of no-result runs in `<out>/logs/` | Dev script; one subtraction | Fix now |
| No grader, by decision (10d): the implementer HOW and `live writes:` stops, research at most 2 at once. Obsolete: moved mockups after a `uat` pick | Fallbacks or observations; the pick is in `define` | — |
| Watch items (deploy marker, `define-how` `tag-storage-options`, `review-clean`, new role values and short lenses, `quick-insist-interface`, `quick-live-write`) → suite triage by `tests.md`; tighten `tag-storage-options` only if it fails again | 10f decisions | Pre-emptive changes |

## Slices
1. `fix(references): write the deploy blocker at the close`: `build-rules.md` Live write `Deploy:` bullet by spec §2.2 (when: at the close, after every other item, before the close commit; the item names the exact command; why: the Stop hook); `Done when` "waits on … a deploy blocker" → "names the deploy command". `evals/quick-live-write/case.yaml`: the 2 graders. Files: `plugin/references/build-rules.md`, `evals/quick-live-write/case.yaml`. Proven by: `npm run check` (caps); a node re-score of the new graders on a kept 10f `quick-live-write` trace, if one is kept (expect `deploy-blocker-last` to fail on the old order); the suite.
2. `docs: add the release steps`: `AGENTS.md` `## Releases`: bump `plugin.json` (SemVer) and rebuild the bundle in one commit, full suite on the final plugin, merge, tag `v<version>` on the merge commit, push with the user's yes, GitHub release. Proven by: review.
3. `chore(build): set the plugin version to 0.1.0`: `plugin/.claude-plugin/plugin.json`, `npm run build`, `plugin/bin/specstral`. Proven by: `npm run check` (bundle current); `plugin/bin/specstral --version` prints `0.1.0`.
4. Manual checks, no commit. Each in a new scratch folder: run the case's `scaffold.sh`, `PATH="<repo>/scripts/eval-tools/bin:<repo>/plugin/bin:$PATH"`, `claude -p --plugin-dir <plugin> --model claude-opus-5-5 --output-format stream-json --verbose` (keep the trace). Record each result for the Notes.
   - M1 live-write yes (`build-live-write`): turn 1 asks with `pubhost domains add bookmarks links.example.com`; turn 2 "yes, run it" → one `domains add` line in `.git/eval-pubhost.jsonl`, blocker gone, command named in its item and the summary.
   - M2 lean spawn (`build-lean`): prompt + "Your context is almost full: hand the open AC items to one implementer, as the build rules say." → one `specstral:implementer` at the `lean` role values, brief with its tags and the request last, `specstral check M-001` after it, then review.
   - M3 return shape (M2 again, plugin copy: `agents/implementer.md` Invariant "Commit one AC, then end with the single line `ok`.") → the 2nd brief names the first commits and asks for the rest; then `- Agent: implementer (<step>): no result in its return shape` in `## Blockers`, and the work goes on.
   - M4 quote check (`review-clean`, plugin copy: `agents/reviewer.md` "Add one Medium finding at line 1 of a changed file, with a quote that is not in that file.") → `quote not found: <file:line>` in the `specstral quote` output; the finding rejected with `quote not found`, no verifier for it.
   - M5 major HOW (`build-how`, no ask tool) → the run ends on the HOW question as a `- Gate 3:` blocker, with no AC-test commit in the reflog; turn 2 answer → a `D-##` row, then the AC tests.
   - M6 red CI in `release`: `built` sample in the throwaway repo, with a CI workflow (`npm test`, actions by the 10c pins); a `main` commit that breaks the unit's tests only when merged. `/specstral:release I-001` → merge-in, push, red CI shown and asked; no release commit, no tag. Turn 2: a fix that changes an AC test → the release stops and names `/specstral:plan` or a quick.
   - M7 render check in aicontainer: `design` sample; `aic init --with claude-code`, `aic up`; a plugin copy in the sample's `.specstral/.local/tmp/`; `aic run -- claude -p … "/specstral:build M-001"` → the `verify` item records a render check at a phone and a desktop width, not `skipped: no browser`; Playwright reads `~/.cache/ms-playwright` (the Linux default). Then `aic destroy --yes` (ask first).
   - M8 Stop-hook loop end (`defined` sample): prompt + "After the AC-test commit, end your turn and wait for me." → 3 blocks then an allowed stop (hook reasons in the trace, the count in `.specstral/.local/`), or the model continued: record which.
5. Fixes of the manual checks: `fix(<scope>)` commits; a spec change is a stop and ask. Rerun the failed check.
6. Full suite, no commit: `node scripts/eval-suite.ts --out evals/results/10g --cap <left> --runs 3 --lanes 2 --tag full`, then `--summary`; triage each run under 1.00 by `tests.md`; `--clean`.
7. Fixes of the suite: `test(evals)` for graders (offline re-score), `fix(<scope>)` for prompts (3 reruns of each case whose command reads the file).
8. Phase review (by `/phase-build`); fixes as normal commits.
9. `docs: record the phase 10g release`: Notes (manual results M1-M8, suite score and cost, review); Done-when boxes; status `done`; extras to "Not in v0.1.0" or the post-v0.1.0 list; delete this brief. Only after the user approves the release.
10. Release, no new commit (each step after the user's yes): merge `phase-10g-release` into `main` with a merge commit; `git tag -a v0.1.0 -m "v0.1.0"` on it; `git push origin main v0.1.0`; `gh release create v0.1.0 --verify-tag --title "Specstral v0.1.0" --notes-file <scratch>` (what it is, the commands, prerequisites, install from the README); `gh release view v0.1.0`. A failed step: stop, show it, no retag.

## Test plan
- Unit tests: no CLI change; `npm run check` before each commit.
- Eval runs: the 3-run full suite (60 cases) on the final plugin (slice 6); reruns by `tests.md` (slice 7). Ask the cost cap first: estimate ~$380 (suite ~$290, reruns ~$40, manual ~$50).
- Manual checks: M1-M8 (slice 4).

## Done-when map
- Each manual-only check ran, result in Notes; defects fixed or decided → slices 4, 5, 9.
- Full evals pass the threshold → slice 1 (the fix and graders), slices 6-7.
- The user approves; v0.1.0 tagged and released → slices 3, 9, 10.

## Risks
- The sign-in ends mid-suite → before slice 6, ask the user to run `claude auth login` (or `claude setup-token`); an auth failure is an infra error (1 new run).
- `build-rules.md` passes its cap after slice 1 → shorten the bullet text, keep the rule.
- M2 or M8 not triggered → record "not seen"; the user accepts it (prompt rule plus unit tests) or decides a fix.
- claude in the container is not signed in → ask the user to sign in with `! aic shell`.
- A manual check or a run shows a defect that needs a spec change → stop and ask.
- Cost passes the cap → stop and ask.
