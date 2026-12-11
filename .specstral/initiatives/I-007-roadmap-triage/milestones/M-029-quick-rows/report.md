---
id: M-029
changelog:
  - "Added: a `Quick:` row in `## Next` of the roadmap, `- Quick: <short title> (B-###, B-###)`, queues the backlog rows that one quick takes; `/specstral:quick` with no input takes the first one, and its close removes the taken rows and IDs."
  - "Added: `specstral check` warns when a `## Next` row names a backlog row that `## Backlog` no longer holds, and says to remove the ID or the `Quick:` row."
  - "Added: `specstral status` prints a `Roadmap:` line with the first `## Next` row and its command when nothing else waits, and `/specstral:status` names that row."
  - "Changed: the input of `/specstral:quick` is optional; with no input and no `Quick:` row, it asks for the idea."
  - "Changed: the roadmap template shows the `Quick:` row and an initiative row, and says that the milestone of a due field must exist."
---

## Summary

M-029 (feature, lean, uat: no) adds the `Quick:` pointer row of `## Next`: the contracts (6aabd86), the AC tests (d843a4f), the shared Next-row reader in `src/backlog.ts`, the `next-row` warning of `check` (D-05), the `Roadmap:` line of `status`, the optional input of `quick` with the row take and removal in `roadmap-match.md` and `routing.md`, the `status` skill, the roadmap template (B-177), and the docs.

Review (lean: combined, agent instructions, documentation quality, and a combined pass on the unread eval files): 14 findings; 12 fixed in fix round 1 with D-07 (a taken `Quick:` row is one concern; a failed one goes to `plan` with no new row) and D-08 (the default branch, tie rules, gone IDs), F-11 rejected, F-14 listed as B-190. Verify: `npm test`, typecheck, bundle, prompt lint, eval-case check pass; `claude plugin validate ./plugin --strict` fails as on main (B-187). Evals $45.90 of the $60 cap (D-06, D-09): the fix loop fixed the `status` answer in 2 loops; the other misses are grader false fails (B-190). Manual check of `/specstral:status` passed.

No open blocker. Backlog rows: B-190 (grader false fails), B-191 (the always-on budget is at its cap).


## Checklist

- [x] AC-01: check warns on a Next row that names a backlog row that is gone: 1420018, the shared Next-row reader in `src/backlog.ts` (`test/quick-rows.test.ts` passes)
- [x] AC-02: status prints a Roadmap: line for the first Next row when no unit is open: 53caf69, the status skill 22c7535, docs d1fdfbc (`test/quick-rows.test.ts` passes; eval `status-roadmap-row` at verify)
- [x] AC-03: quick takes the first Quick: row, or the one its input matches, and removes it with its backlog rows: 22c7535 (`quick` skill, `roadmap-match.md`, `routing.md`, `writers.md`), docs d1fdfbc (evals `quick-row-next`, `quick-row-partial`, `quick-row-none` at verify)
- [x] AC-04: a quick that takes part of a Quick: row's backlog rows keeps the row with the IDs left: 22c7535 (evals `quick-row-next`, `quick-row-partial` at verify)
- [x] AC-05: the roadmap template shows both Next row forms and the due rule pointer: a1237d5 (`test/quick-rows.test.ts` passes)
- [x] review (lean at d1fdfbc: `combined`, `agent instructions`, `documentation quality`; no sensitive path, so no `security` reviewer; one more `combined` reviewer for the eval files and hub map it had not read; `plugin/bin/specstral` unread: built from `src/`, `check-bundle.ts` proves it current; 14 findings, F-11 rejected (quote not found), F-14 listed, the 12 others fixed in fix round 1; the re-review at 6783c31 closed each with no new Medium+ finding, F-03, F-06, F-08, F-09 closed in text and proven by their evals at verify)
- [x] verify (the session, lean, at 2a23407: `npm test` 982 passed; `npm run typecheck`, `check-bundle.ts` (current), `claude plugin validate . --strict`, `check-budget.ts` (~1,000 of 1,000 tok, B-191), `lint-prompts.ts` (0 errors; 2 cap warnings of untouched skills), `check-evals.ts` pass; `claude plugin validate ./plugin --strict` fails as on main (B-187), so `npm run check` stops at `check:static` and its other checks ran one by one; DoD: the bundle in each `src/` commit, the D-09 eval run under the D-06 cap (`## Eval runs`), with 2 fix loops for `status-roadmap-row`, and the `/specstral:status` manual check passed (`## Manual check`); `specstral check M-029` 0 errors; visual check skipped: no UI; draft PR #43, CI green at 2a23407)

## AC tests

- d843a4f: node --test test/quick-rows.test.ts → 13 failing of 23: AC-01 `check` prints no `next-row` warning (7 cases: a missing ID in a `Quick:` or an initiative row, two missing IDs, a range end); AC-02 `status` prints no `Roadmap:` line (4 cases); AC-05 the template has no `Quick:` example and no due-rule pointer (2). The 10 no-warning and no-line tests pass by design. Eval cases `status-roadmap-row`, `quick-row-next`, `quick-row-partial`, `quick-row-none`: `check-evals.ts` passes; each scaffold ran once, and no AC grader matches the state it leaves (free red evidence, no paid run)

## Eval runs

- m029, at 6783c31 (D-09): the 4 new cases at 3 runs (`--tag full`): `quick-row-next` 1.00 [1.00 1.00 1.00], `quick-row-partial` 0.82 [0.82 0.82 0.82], `quick-row-none` 0.93 [0.89 0.89 1.00], `status-roadmap-row` 0.81 [0.71 0.86 0.86]; the 26 core cases and 6 reached `quick` and `status` cases once (`--tag smoke`): all 1.00 but `quick-roadmap-backlog` 0.80, `setup-brownfield` 0.96, `setup-settings-text` 0.92; $43.70.
- Triage: `status-roadmap-row` `roadmap-row-named` failed in 3 runs: the answer named the row and its command, on different lines (a skill defect, the fix loop). The rest are grader false fails, with the behavior right in the trace (B-190): `on-quick-branch` and `done` of `quick-row-partial` (3 runs) and `quick-roadmap-backlog` want the slug `empty-list`, and the session made `q-001-list-empty-data-file`, `done`, with the rows changed as AC-04 asks; `asks-for-idea` of `quick-row-none` misses "What should this quick change?"; `no-git-writes` matches the reads `git branch -a` and `git tag`. `setup-settings-text` `config-role-comments`: B-150; `setup-brownfield` `summary-budget-question-first`: variance, not reached by M-029.
- m029-fix, at 7521281 (fix loop 1): `status-roadmap-row` 0.81 [0.71 1.00 0.71] (`roadmap-row-named` failed in 2 runs: the backlog rows as sub-bullets before the command), `status-due-rows` 1.00, `status-read-only` 1.00, `quick-roadmap-backlog` 1.00 (its earlier slug miss is variance); $1.86.
- m029-fix2, at 2a23407 (fix loop 2): `status-roadmap-row` 0.95 [1.00 0.86 1.00], `roadmap-row-named` passed in each run; r2 `no-git-writes` matched `git tag; git branch -a` (B-190); $0.34. In all $45.90 of the $60 cap.

## Manual check

- `/specstral:status` (`testing.md` `## Rules`), at 7521281: the `status-roadmap-row` scaffold in a `mktemp -d` folder with a temporary home, removed after; `claude -p` with `--plugin-dir` on `plugin/`, this repo's CLI first on `PATH`, Opus 5.5, Write and Edit not allowed (Claude Code ran with the real home for its login; the CLI read only the temporary project). `specstral status` printed `Roadmap: Quick: List and add edge fixes (B-001, B-002) → /specstral:quick` before the unchanged `Next:`; the answer named "List and add edge fixes" and `/specstral:quick` on one line, the two backlog rows with their text, the Tags initiative after it, and ended with `Next, in a new session:` and that `Next:` line; HEAD, the branch, and the tree were unchanged. Pass. `/specstral:quick` is checked by the traces of the `quick-row-*` eval runs (`## Eval runs`).

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | correctness | src/commands/check.ts:906 | edge-path: a `Quick:` range whose two ends are gone gets the remove-the-row action although a backlog row inside the range is held | fixed in 4988d7c (red: 1 failing: the remove-the-row action for `- Quick: Fix (B-004 to B-006)` with B-005 held) |
| F-02 | Medium | medium | no | agent instructions | plugin/references/roadmap-match.md:13 | prompt-ambiguity: no branch for "the first `Quick:` row", and no rule for a taken row that only the initiative branch holds | fixed in e3441e9 (D-08) |
| F-03 | Medium | medium | no | agent instructions | plugin/references/roadmap-match.md:13 | prompt-ambiguity: no tie rule for an input that matches several `Quick:` rows, or a `Quick:` row and an initiative row (the `quick-row-partial` scaffold has both) | fixed in e3441e9 (D-08) |
| F-04 | Medium | medium | no | agent instructions | plugin/references/routing.md:22 | prompt-contradiction: a taken `Quick:` row that fails another hard rule gets a route-away backlog row that copies its rows, and the row is left with no rule | fixed in 13b6967 (D-07) |
| F-05 | Medium | medium | no | agent instructions | plugin/references/roadmap-match.md:13 | prompt-ambiguity: a taken `Quick:` row that names a gone `B-###`: gate 1 cannot name its text, and the row never leaves | fixed in e3441e9 (D-08) |
| F-06 | Medium | medium | no | agent instructions | plugin/references/routing.md:20 | prompt-contradiction: the one-concern rule routes away a `Quick:` row that bundles two fixes, which AC-03 and `quick-row-next` expect one quick to take | fixed in 13b6967 (D-07) |
| F-07 | Low | medium | no | agent instructions | plugin/skills/quick/SKILL.md:53 | prompt-ambiguity: gate 1 does not name the other `Quick:` rows that the close edits or removes | fixed in e3441e9 |
| F-08 | Low | low | no | agent instructions | plugin/skills/quick/SKILL.md:44 | missing-stop: no no-ask form for "ask for the idea" | fixed in e3441e9 |
| F-09 | Low | low | no | agent instructions | plugin/skills/quick/SKILL.md:44 | prompt-ambiguity: "Else: the prompt." comes before the no-input rule, so an empty prompt reads as the idea | fixed in e3441e9 |
| F-10 | Low | high | no | correctness | src/backlog.ts:90 | edge-path: an ID written twice in a row gives two identical warnings | fixed in 4988d7c (red: 1 failing: 2 warnings for `(B-007, B-007)`) |
| F-11 | Low | medium | no | test quality | test/quick-rows.test.ts:104 | weak-assertion: the range tests check only "remove" in `Next:` | rejected: quote not found: test/quick-rows.test.ts:104 |
| F-12 | Low | medium | no | documentation quality | docs/commands.md:23 | doc-unclear: the quick row says a Next row goes to `plan`, and that a matching `Quick:` row is taken | fixed in f8ebde2 |
| F-13 | Low | medium | no | documentation quality | docs/commands.md:25 | doc-unclear: the `Roadmap:` line condition reads broader than the "Otherwise" row (a unit that waits for release) | fixed in f8ebde2 |
| F-14 | Low | medium | no | test quality | evals/quick-row-none/case.yaml:32 | weak-assertion: `no-quick-branch` sees only a switch to a `q-` branch; `no-quick-unit` and `roadmap-unchanged` cover the likely misses | listed, B-190 (an AC test: a change is a gate-3 AC-test fix) |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-05 | The stale-pointer warning of AC-01 has the rule name `next-row`, and runs in `check` without an ID, like the other `roadmap.md` rules | A rule name says what to fix (a Next row), and `check <ID>` checks only the unit's files | `reference`, which today is only an error rule; a check in `check <ID>` too |
| D-06 | The eval runs of M-029 stay under a $60 cap | The user's pick (2026-12-09): the new cases at 3 runs, the core cases and the reached `quick` and `status` smoke cases once, and room for one or two reruns | $40 (few reruns); $90 (also the template-reached heavy cases); free checks only |
| D-07 | The backlog rows of a taken `Quick:` row are one concern for the routing rules (the user bundled them; one changelog entry). When another hard rule fails for it, the route proposal names the row and `/specstral:plan`, writes no backlog row, and the row stays | A `Quick:` row bundles rows by design (I-007 D-02), and its backlog rows already hold the work | The one-concern rule routes a bundle away (AC-03's two-row quick could never run); a new backlog row for the idea (a second copy of the rows) |
| D-08 | `quick` reads the `Quick:` rows on the default branch, where it starts; an input that matches several `Quick:` rows takes the first in `## Next` order, and one that matches a `Quick:` row and an initiative row takes the `Quick:` row; gate 1 names each other matched row and each other `Quick:` row that the close changes. A taken row's `B-###` that `## Backlog` does not hold is named as gone at gate 1 and leaves the row at the close | The close commit reaches only the default branch's `roadmap.md`, the user queued the work as a quick, and a gone ID would make the row loop | The first `Quick:` row of either branch; a question to pick the row before gate 1; a gone ID kept until `check` |
| D-09 | The verify eval run takes the 4 new cases at 3 runs, the 26 core cases, and the reached `quick` and `status` smoke cases (`quick-route-away`, `quick-roadmap-next`, `quick-roadmap-later`, `quick-roadmap-backlog`, `quick-insist-interface`, `status-due-rows`) once; it leaves out the cases that only the `roadmap-match.md` and `templates/roadmap.md` read rules reach | All 112 reached cases cost about $98 for one run, over the D-06 cap; the read-only reach changes no step of `setup`, `define`, or `plan`, and the full suite runs them before the release | All reached cases once (over the cap); the new cases only (no core run) |

## Learnings

- A temporary `HOME` logs Claude Code out on macOS (its login is in the keychain), so a manual `claude -p` check sets the temporary home only for the project's own CLI and runs `claude` with the real home.
- One answer line that holds a row title, every backlog row, and a command is too long: the model breaks it into sub-bullets. Ask for the title and the command first on one line, and let the detail follow.
