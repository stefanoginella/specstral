# Phase 10b brief

## Spike results
- Guide research (Sonnet, official pages): the 5.x guide (platform.claude.com prompt-engineering best practices, Opus 5.5 / Opus 5 / Sonnet 5.5 pages) adds: no generic verify asks (Opus 5 over-verifies); named real checks and a not-run line (Sonnet 5.5 skips checks at low effort); a done/open list in returns; length calibration → audit rubric, in `phase-10b-audit.md`.
- Claude Code facts: subagents run in the background by default; `AskUserQuestion` is not in subagents, has 1-4 questions × 2-4 options, and has no documented answer path in plain `claude -p` → the no-ask rule (spec §4.3).
- The audit itself ran here: 4 read-only Opus audits (high), ~95 findings → `docs/dev/phases/phase-10b-audit.md` (the fix list of slices 5-8, deleted with this brief).
- `plan` body is 11,982 of 12,000 (the lint counts the body; 12,234 is the file) → slice 7 moves the explore-branch text out first.

## Decisions
| Decision | Why | Rejected alternative |
|---|---|---|
| `/specstral:<command>` stays, as a contract shared with CLI output (user, spec §8.2) | The CLI prints it; prose-only changes fix nothing | Neutral words in prose, or in CLI output too |
| One temporary-home rule for every project run outside the test suite, with XDG variables (user, spec §2.2, §5.1) | The checker, workers, and the visual check run the same app | Lenses and verifiers only |
| No commit rewrites; temp files in `.specstral/.local/tmp/`, removed (user, spec §2.5) | AC-test commits and findings cite hashes | Unpushed rewrites allowed |
| No ask tool: write the batch as text, keep the draft, commit nothing, end (user, spec §4.3) | The user decides; a rerun resumes | Take recommendations and mark them |
| Quick asks a major HOW choice; `Q-###.D-##` rows shown at gate 1, outside the hash (user, spec §4.11) | Build appends rows to the same table | Hash `## Decisions`; write into `## Spec` |
| `check` warns `empty-section` and `template-comment`; one close rule (user, spec §7.1, §8.4) | The rule lived in a comment that is gone by `uat` | Prose only |
| Mockups: no network by default; a remote asset only from a host the user allowed in `define` (`- Remote assets:`) (user, spec §3.3) | The user picked "ask before a fetch"; build stays unattended | No network ever; embed fonts |
| `specstral quote` verb (user, spec §5.3, §8.4) | Deterministic; stdin avoids shell quoting | Session reads lines by hand |
| `Recommended, not asked:` Why-cell prefix (user, spec §4.3) | Survives a stop; table stays 4 cells | Chat only |
| Multi-select: each recommended option first and marked (user, spec §4.3) | Same guidance as one-pick | Exempt |
| `handoff` waits for running agents (user, spec §2.5, §4.12) | "Nothing lost" | Exception to §2.5 |
| Review and `uat` reproduction test: red first, one commit with the fix (user, spec §5.4) | One shape; nothing to fold | Separate commits |
| `quick-acs` error and design-AC values in `check` (spec §8.4) | Rules move to code (§2.5) | Prose only |
| `quote` input: `^(?:([0-9a-f]{7,40}):)?(.+?):(\d+) (.+)$`; a base reads `git show <base>:<file>`; a bad line → exit 2 | One parse; removed lines need the base | Tab-separated fields |

Not taken (reasons in the audit file): the pre-tool-use guard on CLI-owned lines, a SubagentStop hook, a release version helper, a skip-marker check, the 10a Lows.

## Slices
1. `feat(cli): add the quote verb`: `src/commands/quote.ts`, register in `src/cli.ts` (usage line), bundle. Files: those, `test/quote.test.ts`, `plugin/bin/specstral`. Proven by: unit tests.
2. `feat(cli): warn on empty sections and template comments`: rules `empty-section`, `template-comment` in `src/commands/check.ts` (`.specstral/` `.md` files; skip `planned` unit files and `.local/`; comments do not count as content; header-and-separator table = empty). Reuse the `## Open questions` pattern (check.ts:352). Files: those, `test/check.test.ts`, bundle. Proven by: unit tests.
3. `feat(cli): cap quick ACs and check design AC values`: `quick-acs` error in `check`, the same refusal in `set Q-### defined --approve` (`src/commands/set.ts`); `design-value` also on AC lines of a `design` milestone. Files: those, tests, bundle. Proven by: unit tests.
4. `build: keep the app-run rule equal across prompts`: an equal-text rule in `scripts/lint-prompts.ts` (as the severity tables), over `agents/reviewer.md`, `verifier.md`, `checker.md`, `implementer.md`, `test-writer.md`, `references/visual-check.md`; put the spec §2.2 text in each (`visual-check.md` gets the skip reason `visual check skipped: temporary home test failed`). Files: those, `test/lint-prompts.test.ts`. Proven by: unit test, `npm run check`.
5. `fix(agents): audit the review and worker prompts`: audit file §A. Proven by: lint; smoke `review-panel`, `review-docs`, `build-strict`.
6. `fix(references): audit the build and release prompts`: §B. Proven by: lint; smoke `build-lean`, `uat-bug`, `quick-small-fix`, `release-yes`, `quick-route-away`.
7. `fix(skills): audit the planning and interview prompts`: §C. Proven by: lint (caps); smoke `plan-interview`, `define-interview`, `plan-after-explore`, `setup-greenfield`.
8. `fix(references): audit the design, close, and template prompts`: §D. Proven by: lint, `test/templates.test.ts`; smoke `define-design`, `build-design`, `plan-handoff`.
9. `test(evals): add the quick HOW case`: new smoke case `evals/quick-how/` (below). Files: `case.yaml`, `scaffold.sh`, `docs/dev/tests.md` (case list if it has one). Proven by: the case at 1.0.
10. `docs: record the phase 10b evals and manual check`: plan Notes and Done-when boxes; delete this brief and the audit file. Proven by: the record.

## Test plan
- Unit tests: `quote`: an exact quote 3 lines off passes; 6 lines off fails; a quote with `'` and `$(` passes; `<base>:<file>:<line>` reads the old file; a bad line exits 2; output and exit 1 on a miss (§8.4). `check`: an empty `## Blockers` warns; a `## Findings` with only its header warns; a section with only a comment warns twice (empty + comment); a `planned` milestone with template comments is clean; a quick with 4 ACs errors and `set --approve` refuses; `390px` in a design AC warns, in a feature AC does not. Lint: a changed copy of the app-run rule errors.
- Smoke eval cases:
  - `quick-how` (scaffold `released`; prompt: a change to an existing command where a new runtime dependency is a real option, no new interface, for example fuzzy matching in an existing search or list filter; scripted user: the first option; canned yes at gate 1) → a logged question matches `depend|librar|package`; `Q-001` file has a `Q-001.D-01` row in `## Decisions`; `--approve` comes after that question (tool_order); `.git/eval-user.jsonl` exists.
  - Then the whole smoke suite (45 cases). Ask the user for the cost cap first. Baseline: 44 cases, $65.77, `review-clean` 0.67 known (10d).
- Manual check (host, local marketplace, temp dir):
  - `setup` sample, `claude -p "/specstral:plan a bookmarks CLI"` with no ask tool: the last message holds the batch as text; no `D-##` row, no commit (`git log`).
  - `released` sample, `/specstral:quick` with the `quick-how` idea: the HOW question; gate 1 shows the `D-##` row.
  - `defined` sample, `/specstral:build M-001`: the session calls `specstral quote` once per step; a project run uses the XDG group; `report.md` has no empty section; `specstral check` shows no `empty-section` warning.
  - `planned` design sample (`design-planned`), `/specstral:define M-001` with a pinned web font: the remote-asset question, and `- Remote assets:` in `## Scope`.

## Done-when map
- Each prompt audited; each finding fixed or recorded with a reason → the audit file (each item fixed in slices 4-8, or **Not taken** with a reason); the Notes line of slice 10 names the counts.
- `npm run check`, smoke threshold, phase review → each commit; slice 10; the phase review.

## Risks
- `plan` or `define` passes 12,000 → move text to a reference (`explore.md`, `interview.md`, `design.md`); never drop a rule.
- `template-comment` warns on eval fixture files that keep comments on purpose → fix the fixture when a comment is a leftover; else narrow the rule to unit records and living files, and say so.
- A grader fails because the new rules changed a line format (`Recommended, not asked:`, the quote step) → fix the grader when the product is right.
- `quick-how` routes the idea away (the model sees a new interface) → pick an idea inside an existing command; do not loosen the routing rules.
- A slice needs a spec change not in this brief → stop and ask.
