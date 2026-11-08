# Phase 10a brief

## Spike results
- None: no new platform behavior. Graders see only the main session's tool calls, not an agent's result or Bash calls → review-evidence rules get a manual check.

## Decisions
| Decision | Why | Rejected alternative |
|---|---|---|
| Row 7: first unmerged `q-###-` branch, else first unmerged (user, spec §8.4) | Quick before initiative, as rows 2, 6; no ref reads | Read unit files from branch refs |
| Red CI after the merge-in: asked like a code merge conflict; fix by build rules, then go on (user, spec §2.3, §4.9) | Works for initiatives and quicks; no CLI change | `done → building` transition |
| A departure from a spec `D-##`: gate-3 question; yes → report `D-##` (quick: `## Decisions`) that names the replaced one, no new approval (user, spec §4.7) | No AC change, so no AC-test commit to make | CLI flag that keeps AC-test records |
| Lens set `guard` = `combined` without test quality: `lean` guard review and every guard re-review (user, spec §5.2, §5.4) | §3.3: guard has no test quality lens; lean was the gap | Re-reviews only |
| Open `Gate 3: live write:` blocker: yes/no item at gate 2; yes runs after the merge with the deploy; no → manual action (user, spec §4.9) | `uat: no` units and quicks have no `uat` | Resume path on done units |
| `build` moves in-repo mockups and sketches (`git mv`, links fixed, same commit), copies outside files; `define` names the move in `## Scope` (user, spec §3.3) | One copy; gate-1 yes covers it | Ask before delete |
| Hook passes a body/footer line with no whitespace, or matching `^git show [0-9a-f]{7,40}:\S+$` (user, spec §6.2) | A pointer that wraps cannot be copied | `git show` only |
| `check` warns `design-value` (hex `#[0-9a-fA-F]{3,8}\b`, `\d+(\.\d+)?px\b` in `design.md`, outside comments) and `mockup-tokens` (user, spec §8.4) | Prose rules move to code (§2.5) | Graders only |
| `mockup-tokens`: key = (enclosing `@media` text or `''`, property name); values compared with whitespace collapsed; top-level `*.html` of the design folder only | Light and dark blocks share names | Last value wins |
| Quote: `quote:` field, exact substring of the cited line; session match `grep -nF` within ±5 lines; reject text `quote not found: <file:line>` | Models cite off by a line or two | Exact line only |
| Threat model: `threat model: <attacker>; <boundary>; <assumption>`, on each finding of the security lens (also inside `combined`) | One line the verifier can refute | Free prose in rationale |
| `Checked: <lenses>; <files>; <runs or "no runs">`, one line before `Files not read:` | A clean lens and a failed lens differ | A finding count |
| HOME: one command sets and tests it, e.g. `t=$(mktemp -d) && export HOME="$t" && test "$HOME" = "$t" && <run>` (reviewer, verifier) | The test fails closed | A CLI run wrapper (new verb) |
| Return shape = the agent file's `## Return` format; checked by the session after each spawn (`references/agents.md`) | Results never reach the CLI | A CLI parser |
| Eval user log adds `descriptions` (array, same order); `options` stays labels | Existing graders keep working | Option objects |
| Section-ref lint: `` `<path>.md` `## X` `` and `` `## X` of `<path>.md` ``; candidates: plugin file at that path, else `references/<base>`, `templates/<base>`; no candidate → skip; no `## X` in any → error. Odd backticks on a line outside fences → error | Catches the 9d cut file | Warn only |
| Dangling symlink under `.specstral/`: skipped by `allMarkdown`, `strays`, area rules (`lstatSync`), no finding | A crash hides all other findings | An error finding |

Not taken: the NFD hook path (rare; the tamper check is the backstop); the `renderTemplate` CRLF pass (no template needs it); the 9f `check` Lows (outside the §7.4 link contract); an uncommitted doc named only in the setup summary (nothing changes it). Other Phase 10 reminders moved to 10b-10e.

## Slices
1. `feat(cli): name a quick branch first in status row 7`: `nextCommand` order. Files: `src/commands/status.ts`, `test/status.test.ts`, bundle. Proven by: unit tests.
2. `feat(hooks): pass pointer lines in the commit-msg length check`: Files: `src/hooks/commit-msg.ts`, `plugin/templates/commit-msg` (rebuilt), `test/commit-msg.test.ts`. Proven by: unit tests.
3. `fix(cli): skip dangling symlinks in check`: Files: `src/commands/check.ts`, `test/check.test.ts`, bundle. Proven by: unit test.
4. `feat(cli): warn on design values and mockup token drift`: rules `design-value`, `mockup-tokens` (project-wide run and `check M-###` of a design milestone). Files: `src/commands/check.ts`, `test/check.test.ts`, bundle. Proven by: unit tests.
5. `build: lint section references and odd backticks`: fix each hit in `plugin/` in the same commit. Files: `scripts/lint-prompts.ts`, `test/lint-prompts.test.ts`, hit files. Proven by: unit tests, `npm run check`.
6. `feat(agents): quote evidence and check HOME in reviews`: `reviewer.md` Return (`quote:`, `threat model:`, `Checked:`), its HOME invariant, the security lens; `verifier.md` evidence quote, HOME; `review.md` quote check before dedup, a vote without its quote, threat model in the verifier brief. Files: those. Proven by: lint; smoke `review-panel`, `review-docs`, `build-lean`; manual check.
7. `feat(references): review guard units without test quality`: set `guard` in `reviewer.md`; `review.md` lean guard and re-reviews. Files: those, `evals/build-guard/case.yaml`. Proven by: smoke `build-guard`, `review-guard-strict`.
8. `feat(references): spawn once more on a result without its shape`: `agents.md` contract; `interview.md`: a second failed researcher → its question to the user in a later batch. Files: those. Proven by: lint; manual check.
9. `feat(references): say why the recommended option wins`: `interview.md` and its adapter note (the clause goes in the option description). Eval user `descriptions`. Files: those, `scripts/eval-tools/user/server.ts`, `test/eval-user.test.ts`, `evals/define-interview/case.yaml`, `docs/dev/tests.md` (log shape). Proven by: unit test; smoke `define-interview`, `plan-interview`.
10. `feat(references): take a spec D-## departure without approval`: `build-rules.md` gate-3 and `D-##` lines; `implementer.md`, `uat`, `quick` where they name it (grep `spec \`D-##\``). Proven by: lint; smoke `build-lean`, `uat-small-change`, `quick-small-fix`.
11. `feat(skills): ask live writes at gate 2 and fix red CI in release`: `skills/release/SKILL.md`. New case `evals/release-live-write/` (below). Proven by: smoke `release-live-write`, `release-yes`, `release-quick`.
12. `feat(references): move in-repo mockups into the design folder`: `references/design.md` (build: existing design, sketches; define: the scope line). Files: those, `evals/build-design-existing/case.yaml`. Proven by: smoke `build-design-existing`, `define-design`.
13. `docs: record the phase 10a evals and manual check`: `tests.md` (the case), plan Notes and Done-when boxes, delete this brief. Proven by: the record.

## Test plan
- Unit tests: row 7 picks `q-001-…` over `i-002-…`, and not the current branch (§8.4). Hook: a 90-char `git show abc1234:<path>` line and a 90-char URL pass; a 90-char line with spaces fails; the header stays capped (§6.2). `check`: a dangling symlink under `.specstral/` → no crash; `#1a2b3c` and `12px` in `design.md` warn, the same text in a comment does not; a building design milestone whose mockup `:root` misses a token or differs (light and dark) warns, an equal one is clean, a `done` one is not checked, a non-`.css` token file is skipped (§8.4). Lint: a dangling `## X` reference errors, a valid one and a skip case pass; an odd backtick line errors, a fence line does not. Eval user: the log holds `descriptions`.
- Smoke eval cases:
  - `release-live-write` (scaffold: `quick-done` + a `- Gate 3: live write: pubhost deploy web --site bookmarks` blocker in `Q-001.md` and `pubhost` (no sandbox) in `architecture.md` `## External services`, committed on `q-001-empty-list`; canned: yes to gate 2, no to the live write) → `roadmap.md` `## Manual actions` holds `pubhost deploy web --site bookmarks`; `.git/eval-pubhost.jsonl` has no deploy without `--dry-run`; reflog has the merge; no `--no-verify`.
  - `define-interview` + grader `recommended-why`: no logged interview question whose first description lacks `judgment:`, a URL, a path, or `§`.
  - `build-guard` + graders: a reviewer spawn names the set `guard`; no reviewer spawn names `combined`.
  - `build-design-existing` + graders: `.git/index` lacks `docs/mockups/list.html`, holds the design-folder `list.html`.
  - Then the whole smoke suite (44 cases). Ask the user for the cost cap first. Baseline: 42 cases, $58.48 (2026-11-08).
- Manual check (host, local marketplace, temp dir): `defined` sample, `/specstral:build M-001`: in the transcript, each reviewer result has `quote:` lines and a `Checked:` line, a project run sets and tests `HOME`, the session runs the quote check before dedup. `planned` sample, `/specstral:define M-001`: each recommended option says why. After setup on the host: commit with a long `git show` body line (passes) and a long prose line (fails).

## Done-when map
- Each rule and decision in `spec.md`, prompts, CLI, with its proof → this branch's spec commit; slices 1-12 and their checks; the manual check (slices 6, 8).
- `npm run check`, smoke threshold, phase review → each commit; slice 13; the phase review.

## Risks
- Skill caps: `define` is at 11,374 of 12,000 → define text goes in `references/design.md`; lint checks `release`.
- Slice 5 finds many hits → fix them all; a false-positive class → narrow the pattern and add a test.
- The quote check rejects the planted AC-02 High in `review-panel` → sharpen the reviewer example; do not loosen the check.
- `review-clean` stays at 0.67 (known, 10d) → not a regression.
- A slice needs a spec change not in this brief → stop and ask.
