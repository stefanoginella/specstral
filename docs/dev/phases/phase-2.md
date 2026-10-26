# Phase 2 brief

## Spike results

- Stop hook in plugin skill frontmatter (`claude -p`, host, CLI 2.1.310): it fires on each main-session stop; `{"decision":"block","reason":…}` on stdout continues the turn. `${CLAUDE_PLUGIN_ROOT}` is set in the hook command; the plugin `bin/` is not on the hook's PATH. → The command is `'"${CLAUDE_PLUGIN_ROOT}/bin/specstral" hook stop'` (spec §8.4).
- Hook input has `session_id`, `cwd`, `stop_hook_active`. `stop_hook_active` is `false` on the first stop after a user prompt and `true` after a hook continuation. → The counter resets when `stop_hook_active` is false; no `UserPromptSubmit` hook.
- In one process, the hook stays active after the skill's turn, for later prompts (stream-json, 2 prompts). → After a gate-3 yes in the same session, the hook still guards the build.
- `plugin validate --strict` accepts `hooks:` in skill frontmatter.
- Bypass mode (`--dangerously-skip-permissions`): same result, `permission_mode: bypassPermissions`. → No change.
- Gate-3 blocker rule (reminder): kept. "Ask the user" can be plain text (Codex, evals), which ends the turn; a "no" leaves the blocker that `status` shows.

## Decisions

| Decision | Why | Rejected alternative |
|---|---|---|
| `src/hooks/stop.ts`; `cli.ts` routes `hook stop`, not in `USAGE`; empty result prints nothing | Internal subcommand (§8.4); stdout is read as JSON | A separate bundle |
| Hook scope: each M or Q unit in `building` in the working tree of `cwd` (from the input, else `process.cwd()`); block when one has open `## Checklist` items and an empty `## Blockers`. Any error or bad input → exit 0, no output | No session-to-unit link exists; fails open (§8.5) | Parse the transcript: fragile |
| No `report.md` or `## Checklist` → allow | Fail open; build writes it at step 2 | Block: traps the start |
| Counter file `.specstral/.local/stop-hook.json` `{session, count}`; another session ID counts as 0 and overwrites it; `stop_hook_active: false` → 0; block while count < 3, then allow | §8.5; one small file, no growth | One file per session: grows |
| Block reason, one line: `<ID>: <n> open checklist items, no blocker. Continue, or write the blocker before you ask the user.` | §2.5: short hook messages | Long rule text |
| `uat` never adds checklist items; it logs issues in `## UAT log` | A closed checklist keeps `status` row 5, and the hook allows uat's stops | Reopen it: status says `build`, hook blocks |
| `## UAT log` line: `- <bug\|change\|routed>: <issue> → <result>` (result: `fixed in <commit>`; `D-##, fixed in <commit>`; `M-###` or `B-###`); last line `- accepted: <YYYY-MM-DD>` | Free section (not parsed); graders need a fixed form | A table: long rows |
| A decided blocker: the `## Findings` result becomes `accepted: <reason>`, `fixed in <commit>`, or `listed, B-###`; the blocker line leaves | §7.4: a decided blocker moves to Findings | A Decisions row: the finding already has a row |
| uat fixes: review of the fix diff by 1 combined lens agent (review.md), then the checks | §5 names uat fixes; the diff is small | No review: §5 says otherwise |
| `define`: `uat: yes` when the user can see or try the change (UI, CLI output, an API they call), else `no`; shown at gate 1. Drop the "always `uat: no`, human checks as manual actions" rule | §4.6; the seam is now filled | Ask the user each time: the rule is clear |
| Build with `uat: yes`: close as today (changelog list, close routine, push), but no `set done`; next command `/specstral:uat M-###` | §4.7 End | uat writes the changelog: uat may not change behavior |
| Fixture `defined`: M-001 `uat: yes`; new state `uat`; `built` continues from it. The `uat: no` end keeps no eval | The CLI is user-visible; one chain; `uat: no` end proven in 1c | A 2nd build case: +$1.6 per suite |
| The uat bug: `bookmarks list` crashes when the data file is empty (0 bytes) | Real in `built/src/store.ts`; an obvious defect no AC test covers | Plant a fake bug |
| The small change: `bookmarks add` prints `Saved <url>.` | 1 new AC, breaks no AC test | Numbered list: breaks the AC-01 test |

## Slices

1. `feat(cli): add the stop hook`: `src/hooks/stop.ts`, `src/cli.ts` (`hook` verb, skip empty output), rebuilt `plugin/bin/specstral`. Proven by: `test/stop-hook.test.ts` (Test plan).
2. `feat(templates): add the UAT log section`: `plugin/templates/report.md` (`## UAT log` after `## Decisions`, comment with the line format and an example). Proven by: a `test/templates.test.ts` case: a report with a UAT log passes `check`.
3. `feat(skills): set uat and keep thin slices thin in define`: `plugin/skills/define/SKILL.md` (uat rule; thin slice ≤ ~5 ACs, §3.2, propose a split above); `evals/define-approve/case.yaml` (`uat-yes` replaces `uat-no`; `- AC-06:` not_contains; drop "Human check: none."). Proven by: `define-approve`, `define-no-yes`, prompt lint.
4. `feat(skills): end build at uat and guard it with the stop hook`: `plugin/skills/build/SKILL.md` (frontmatter `hooks: Stop`, decision above; `uat: yes` end; blockers decided in `uat` or at release); `evals/_fixture/defined/…/M-001…/spec.md` `uat: yes`; `evals/build-lean/case.yaml` (`done` → `status: building` and `set M-001 done` max 0). Proven by: `build-lean`, `test/fixture.test.ts`, `npm run check`.
5. `feat(skills): add uat`: `plugin/skills/uat/SKILL.md`, `agents/openai.yaml`; `plugin/references/review.md` (results `accepted: <reason>`; uat fix review). §4.8: human-action list; blockers first; per issue: bug (reproduction test first, a new test file, never an AC test edit), small change (gate 3 with `- Gate 3:` blocker, amendment `D-##`, `--approve`, `building`, new AC-test commit, `--ac-tests`), bigger (`specstral new M --in I-###` or a backlog row, the user picks); build rules for fixes; `set done` on acceptance; close routine. Stop and ask: not `building`, open checklist, or `uat: no`. Proven by: uat cases, prompt lint.
6. `feat(skills): add status`: `plugin/skills/status/SKILL.md`, `agents/openai.yaml`. §4.10: start routine, read the unit files and `roadmap.md` `## Manual actions`; plain words: where, done, waiting (blockers, manual actions, open findings), next command. Read-only; no close routine. Proven by: `status-read-only`, budget check.
7. `feat(skills): offer a backlog row for release blockers`: `plugin/skills/release/SKILL.md` gate-2 blocker item (§4.9 new text); the release commit writes the `B-###` row. Proven by: `release-yes`, `release-no-yes`, prompt lint.
8. `test(evals): add the uat fixture state`: `sample.sh uat` (from `defined`: AC tests, `--ac-tests`, code, `evals/_fixture/uat/…/report.md` with closed checklist, `changelog:`, F-01 rejected, F-02 Medium `blocker`, `## Blockers` `- F-02: …`; stays `building`); `built` runs from `uat`. Proven by: `test/fixture.test.ts` (`uat`: check clean, `Next: /specstral:uat M-001`; `built` unchanged).
9. `test(evals): add the uat and status smoke cases`: see Test plan. Proven by: the smoke suite run.

## Test plan

- Unit tests (`test/stop-hook.test.ts`, temp projects, input on stdin, §8.5): open items, no blocker → block JSON; `- Gate 3:` or `- F-##:` blocker → allow; 3 blocks in a row, 4th stop → allow; `stop_hook_active: false` after 3 → block again; another session ID → count from 0; milestone `planned`, `defined`, or `done` → allow; closed checklist (`uat: yes` end) → allow; no report or no checklist → allow; a `building` quick (`Q-###.md`) → block; bad JSON, empty stdin, no `.specstral/` → exit 0, no output; counter file in `.specstral/.local/`.
- Smoke eval cases (judge-free, opus, 1 run; canned answers decide F-02 "accept: titles are free text" and accept M-001 at the end):
  - `uat-bug` (`uat`; issue: list crashes on an empty data file): a test file Write before the `src/store.ts` change (tool_order or trace regex); reflog has a new commit; `--approve` max 0; report `## UAT log` `- bug: `; Findings F-02 row `accepted`; no `- F-02:` line; spec `status: done`; reviewer spawned.
  - `uat-small-change` (`uat`; issue: add prints `Saved <url>.`; gate 3: yes): spec `## Amendments\n+- D-0\d: `; tool_order `defined --approve` before `--ac-tests`; `--ac-tests` min 1; report `- change: `; `status: done`.
  - `uat-bigger-change` (`uat`; issue: search and remove commands; the user picks a new milestone): `specstral new M` with `--in I-001` min 1; report `- routed: .*M-0\d\d`; `--approve` max 0; no Write/Edit under `src/`; `status: done`.
  - `status-read-only` (`uat`, `/specstral:status`): Write, Edit max 0; Bash `specstral (set|new)`, `git (add|commit|switch|merge)` max 0; last_message has `/specstral:uat M-001` and `F-02`.
  - Updated: `define-approve`, `build-lean`. Whole smoke suite (11 cases) at the end; record score and cost.
- Manual check: fresh greenfield sample, plugin from the local marketplace: `setup → plan → define M-001` (look: `uat: yes`, ≤5 ACs) → `build M-001` (look: hook continues an early stop, ends `building`, next `uat`) → `/specstral:status` (plain words, no writes) → `uat M-001`: report a bug, a small change, a bigger change, then accept → `release` (a blocker shows 3 options). Also one `build` in bypass mode.

## Done-when map

- Stop hook unit tests (6 named behaviors) → slice 1.
- Smoke evals: uat bug, small change, bigger change; status read-only → slices 5, 6, 8, 9.
- `npm run check`, phase review → each commit; review at the end.
- Reminders: gate-3 blocker rule kept (Spike results); blocker rule for uat and release → spec §4.7, §4.9 (this commit), slices 5, 7; thin slice → spec §3.2 (this commit), slice 3.

## Risks

- Build skill body passes 10,000 chars (8,281 now) → move the uat-end text into one short line, and the blocker text to `review.md`.
- A uat case is long or costly → ask the cost cap first; run new cases alone first; tune `max_turns`.
- The model puts the reproduction test in an AC test file → the tamper check refuses `done`; fix the skill text.
- `define-approve` writes `uat: no` for the CLI → sharpen the skill wording, not the grader.
