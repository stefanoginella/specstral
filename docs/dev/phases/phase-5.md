# Phase 5 brief

## Spike results

- PreToolUse hook in skill frontmatter (host, CLI 2.1.310, bypass mode): a `matcher: "Edit|Write|MultiEdit|NotebookEdit"` hook with `permissionDecision: "deny"` blocks the Edit; the model sees `PreToolUse:Edit hook error: <reason>` and writes the blocker; other edits pass. Input has `cwd`, `permission_mode`, `tool_name`, and an absolute `tool_input.file_path`. → The hook plan holds.
- CI without login: in `node:24` (Node 24.21, Linux), `npm ci`, `npm i -g @anthropic-ai/claude-code@2.1.310`, then `npm run check` passes, including `plugin validate` and `plugin details`. → CI runs the whole `npm run check`; no split.
- `path.matchesGlob` (Node 22, 26): matches `test/**/*.test.ts` (also a file directly in `test/`), `{ts,tsx}`, and `**/__tests__/**`, with no warning. → Use it for the `## Test paths` globs; no own matcher.

## Decisions

| Decision | Why | Rejected alternative |
|---|---|---|
| One module `src/ac-tests.ts` (test paths from `testing.md` `## Test paths`, AC test files, tamper issues) for `check`, `set done`, and the hook. | One definition of "AC test file". | A copy per caller. |
| AC test files = files that match the test paths and that a recorded AC-test commit touches (`git diff-tree --root -r --name-only`). "Last changed" = `git log -1 --format=%H -- <file>`; "uncommitted" = `git status --porcelain -- <file>`. | Plain git, no history walk of our own. | Parse `git log --name-status` once. |
| Traceability reads files from `git ls-files -co --exclude-standard` that match the test paths, and collects full IDs with `\b[MQ]-\d{3,}\.AC-\d{2,}\b`. Superseded: any `(supersedes X)` on an AC line. | One read per test file; a not-yet-committed test counts. | Search per AC. |
| No test paths while a rule needs them → one `test-paths` error. | The rule cannot run without them. | Default globs. |
| The hook covers only the file edit tools; Bash writes are left to the tamper check. | A Bash pattern also denies reads, and a false deny traps the session. | Deny Bash commands that name an AC test file. |
| Hook name `specstral hook pre-tool-use`, one subcommand per event, like `stop`. | Later PreToolUse rules join it. | `hook ac-test-lock`. |
| Caps in one table `src/caps.ts` (file, chars, ≈ lines, hard or soft), plugin rows included; the lint imports them. | Spec §7.5: one table, a visible diff. | Keep `CAPS` in the lint script. |
| Empty `## Open questions` (also the quick `### Open questions`) is an error only when the unit is not `planned`. | `planned` stubs keep template comments. | Error in every state. |
| `quick.md` and `research.md` templates get the `Cap:` comment. `agents-block.md` gets none; the test lists it as exempt. | The block comment would land in the user's `AGENTS.md`. | A comment in the block. |
| `testing.md` template, `## Test paths` comment: the globs cover test helpers and fixtures too. | The AC-test commit may hold a helper, and the tamper check refuses a non-test file. | Leave it to the user. |
| CI: `.github/workflows/check.yml`, on push and on pull requests to `main`; `ubuntu-latest`, `actions/checkout@v4`, `actions/setup-node@v4` (Node 24), `npm ci`, `npm i -g @anthropic-ai/claude-code@2.1.310`, `npm run check`. | The spike proved these steps. A pinned CLI keeps runs comparable. | A latest CLI. |
| `reviewer.md` takes the `review.md` confidence wording ("cited evidence of the defect"). | The lint compares them; today they differ. | Normalize in the lint. |

Spec changes (user-approved, this commit): §2.3, §3.4, §7.5, §8.4, §8.5. Cap rules: `cap` and `summary`; soft next action: split or link, never drop facts.

## Slices

1. `build: run the free checks in CI`: the workflow above. Commit body: why the CLI is installed in CI. Stop and ask before the first push of `main` and the branch to `origin` (private repo). Files: `.github/workflows/check.yml`. Proven by: a green run on GitHub (`gh run watch`).
2. `feat(cli): check file and summary caps`: `src/caps.ts`; `check` measures project files (whole run: all `.specstral/` files and the `AGENTS.md` block; with an ID: that unit's files); lint uses the table; cap comments in `quick.md`, `research.md`. Files: `src/caps.ts`, `src/commands/check.ts`, `scripts/lint-prompts.ts`, `plugin/templates/{quick,research}.md`, `test/check.test.ts`, `test/templates.test.ts`. Proven by: cap tests, template-cap test.
3. `feat(cli): check checklist subsections, open questions, and uat`: Files: `src/commands/check.ts`, `test/check.test.ts`. Proven by: one test per rule.
4. `feat(cli): check AC traceability with superseded ACs`: `src/ac-tests.ts` (test paths, glob, ID scan), the rule, the supersede-target rule. Files: `src/ac-tests.ts`, `src/commands/check.ts`, `test/check.test.ts`, fixtures if a state breaks. Proven by: traceability tests.
5. `feat(cli): add the tamper check to check and set done`: tamper issues in `src/ac-tests.ts`; `check` reports them; `set done` refuses on a tamper issue or a missing record under the current approval. Files: `src/ac-tests.ts`, `src/commands/{check,set}.ts`, `test/check.test.ts`, `test/set.test.ts`, `plugin/bin/specstral`. Proven by: tamper tests.
6. `feat(hooks): deny AC-test edits while a unit builds`: `src/hooks/pre-tool-use.ts`, `cli.ts` hook names, PreToolUse entries in `build` and `quick` frontmatter, a line in `build-rules.md` (a denied edit = write the `Gate 3:` blocker and ask). Files: those, `test/pre-tool-use-hook.test.ts`, `plugin/bin/specstral`. Proven by: hook tests.
7. `feat(skills): write and re-tag superseded ACs`: `define` and `quick` end an AC that replaces an AC of a `done` or `released` unit with `(supersedes <ID>.AC-##)`; `build-rules.md`: the AC-test commit re-tags those old tests with the new AC ID; `testing.md` template comment. New smoke case `define-supersedes`. Files: `plugin/skills/{define,quick}/SKILL.md`, `plugin/references/build-rules.md`, `plugin/templates/testing.md`, `evals/define-supersedes/`. Proven by: the eval case, prompt lint.
8. `build: lint user-only flags and the review tables`: each skill has `agents/openai.yaml` with `policy.allow_implicit_invocation: false`; severity and confidence definitions in `review.md` equal those in `reviewer.md`. Files: `scripts/lint-prompts.ts`, `test/lint-prompts.test.ts`, `plugin/agents/reviewer.md`. Proven by: lint tests (one bad fixture each).

## Test plan

- Unit tests (`node:test`, temp git projects):
  - Caps (§7.5): a hard file (`constitution.md`, `AGENTS.md` block) at the cap → no issue; over → warn; over 1.5× → error. A soft file (`vision.md`) at 1.5× + 1 → warn only, exit 0. Summary over 1,200 → warn; `report.md` over 4,000 without `## Summary` → warn.
  - Template caps: each template's `Cap: N chars` equals `src/caps.ts`; each capped file with a template has the comment, except `agents-block.md`.
  - Sections: `### x` inside `## Checklist` → error; empty `## Open questions` on a `defined` milestone → error, on a `planned` stub → none; `uat: yes` on `guard`, `spike`, `docs` → error.
  - Traceability (§3.7, §8.4): a `done` feature milestone with an AC without a test → error; all tagged → clean; a superseded AC with no test → clean; `(supersedes X)` where X's unit is `building` → error; `building` without a record under the current hash → not traced; no test paths → `test-paths` error.
  - Tamper (§8.4): changed AC test after the record → error; deleted AC test → error; deleted in a later recorded AC-test commit → clean; AC-test commit that touches `src/` → error; uncommitted edit → error; recorded commit not in `HEAD` history → error; `done` unit → not checked.
  - `set done` (§3.4): refuses on each tamper error; refuses a `feature` unit with no record under the current hash (also after a re-approval); allows a `guard` unit with no record.
  - Hook (§8.5): Edit of an AC test file → deny; other file → allow; symlinked path resolves; unit not `building` → allow; record only under an older hash → allow; bad JSON, no git, no `.specstral/` → allow (no output, exit 0).
  - Lint: missing `openai.yaml` flag → error; a different severity threshold → error.
  - Fixture states stay clean (`test/fixture.test.ts`).
- Smoke eval cases: `define-supersedes` (state `released`, on `i-002-tags`; canned answers: `list` also prints each bookmark's tags after its title; yes at gate 1) → `regex` on M-003 `spec.md`: an AC line with `(supersedes M-001.AC-01)`; `tool_used` `specstral set M-003 defined --approve`. Then the whole smoke suite; ask for the cost cap first (≈ $8).
- Manual check: temp project from `sample.sh defined`, plugin from the local marketplace, `/specstral:build M-001`. After the AC-test commit, ask it to change an AC test → denied, and it writes a `Gate 3:` blocker. Then edit an AC test in the shell, commit, `specstral set M-001 done` → refused; `specstral check M-001` names the rule.

## Done-when map

- Unit tests: each cap kind at the cap and at 1.5× → slice 2.
- Traceability with a missing AC test and a superseded AC → slice 4.
- Tamper: changed AC test, deleted AC test, AC-test commit that touches production code → slice 5.
- The hook denies an AC-test edit and allows other edits → slice 6.
- CI runs on this repo and is green → slice 1, green again on the last push.
- `npm run check` passes; the phase review is done → each slice; review at the end.

## Risks

- A fixture state fails a new rule → fix the fixture in the same slice; never weaken the rule.
- `git log -1 -- <file>` names a merge commit (a quick release merged `main` into the initiative branch) → add a test with such a merge; when the rule breaks, add `--no-merges` and record why in the Decisions of the phase summary.
- An eval breaks on the new `set done` rule → fix the fixture, or the skill text when the model skips the record.
- The hook gets a missing file or a path outside the project → `realpath` when it exists, else `path.resolve`; outside → allow.
- CI fails where the docker spike passed → fix the workflow; never skip a check.
