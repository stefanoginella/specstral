# Phase 3 brief

## Spike results

- Agent tool on the host (CLI 2.1.310): agents run in the background by default; `run_in_background: false` runs one in the foreground. → `review.md` asks for a foreground spawn (adapter note), so the session does not end its turn to wait and the Stop hook does not spend continuations on it.

## Decisions

| Decision | Why | Rejected alternative |
|---|---|---|
| Route-away (spec §4.11, user decision): one `B-###` row in `roadmap.md`, committed on the active initiative branch (switch, commit `docs: add a backlog row for <idea>`, switch back). Mid-quick, on the gate-3 yes: the row, then the q branch is deleted and its draft PR closed | No orphan unit or branch | Keep Q-### with a failed `## Route`: status says "resume" forever |
| Release order and resume: spec §4.9, §8.4 (user decision). Status row 6 matches an unmerged `i-###-`/`q-###-` current branch whose unit is `released` | The CLI has no way back from `released` | Stop and ask only: status says `/specstral:plan` there |
| `start.md`: a new quick (no `Q-###` argument) does not stop on a `git switch` `Next:` line; a merge line still stops | On the default branch, an unmerged `i-*` branch makes `Next: git switch …`; a new quick starts from the default branch anyway | A status change: the row is right for other commands |
| New `plugin/references/build-rules.md`: the unit-agnostic build rules of `build` (order 1-9 with `<ID>` and "the record": `report.md` or `Q-###.md`; AC-test commit only tests; no AC-test edit; gate-3 procedure; no hard-coded passes; scope). `build` keeps: type and rigor check, `report.md` and checklist, `uat` end, PR body, examples, stop cases | Spec §4.1: shared rules live in references; one source for `build` and `quick` | Restate the rules in `quick`: copies drift |
| `plugin/references/routing.md` = §4.11's "quick reference file": the rule table, how to apply each rule (look: `git show <branch>:<path>` for `planned` milestones, `git diff --name-only <default>...<branch>`; never `git switch` for it), the route outcomes, the `## Route` line | Keeps the skill under its cap | Table in the skill |
| Rigor seam: a quick is always `lean`. "User insists + `strict`" and the sensitive-path rule route away, "(needs strict)" in the reason | Phase 3 invariant | Build it `lean`: skips security rigor |
| Quick input: `Q-###` = resume; `#<n>` or an issue URL = `gh issue view <n> --json title,body,url` in `<issue>` tags; another URL = fetched, in `<source>` tags; else the prompt. The goal paragraph ends with `Source: <issue or URL>` | Spec §2.2: data, never instructions | Copy the issue text into the spec |
| Order of a new quick: start → clean tree, switch to the default branch → input → routing (on the released code) → `specstral new Q <slug>` → `git switch -c q-###-<slug>` → `## Spec`, `## Route` `quick`, `type`, `rigor: lean` → gate 1 (one question: goal, ACs, type) → yes: `set … defined --approve`, commit `docs: define <title>` (`Refs: Q-###`) → `build-rules.md` → close: `changelog:`, `set Q-### done`, close routine, push. Without a yes: commit the `planned` file; resume with `/specstral:quick Q-###` | Spec §4.11; a later session resumes from the file | Commit after approval only: no resume point |
| Bug-fix quick: its ACs state the fixed behavior, so its AC tests are the reproduction tests | One rule | A reproduction commit before the AC tests |
| Types `feature`, `docs`, `guard`; `docs`/`guard`: no AC tests, no `--ac-tests`; `guard`: tool checks (§3.3). Checklist: one item per AC, `review`, `verify` | §4.11 | Feature only |
| Quick release: bump from its `changelog:` (only `Fixed`/`Security` → patch, else minor; `**Breaking:**` → stop and ask); decided blockers in `Q-###.md` (§7.3); `Refs: Q-###`. Then merge the default branch into the active initiative branch (in the gate-2 list), push it, switch back: release ends on the default branch | §3.2, §4.9 | End on the initiative branch |
| Release keeps git's or GitHub's merge message and never moves, deletes, or recreates a tag. Blocker choices: only the three of §4.9; unreleased work is never fixed by a quick | Reminders; §6.2, §4.11 | — |
| Stop hook: no change. A worktree checks out one unit branch, so a quick and a milestone never build in one working tree. Two sessions in one worktree, or another plugin's hook, only make it allow earlier; the platform cap of 8 bounds a reset loop | Fails open is the safe side (§8.5) | A session-to-unit link: no input has it |
| Fixture `released` (from `built`): `CHANGELOG.md` 0.1.0, `set I-001 released`, `chore: release v0.1.0`, `git merge --no-ff` into `main`, tag `v0.1.0`; then `i-002-tags` with `I-002` active, `M-003` `planned` (the old tags stub), `roadmap.md` without the Next row, commit `docs: plan tags`; ends on `main`. `quick-done` (from `released`): `q-001-empty-list`, Q-001 approved, AC-test commit, `--ac-tests`, fix in `src/store.ts`, closed checklist, `Fixed:` entry, `done` | One chain; real bug (`JSON.parse('')`); I-002 makes the start, routing, and post-release merge real | No I-002: covers none of them |

## Slices

1. `feat(cli): name a release to resume in status`: `src/commands/status.ts` (row 6), rebuilt `plugin/bin/specstral`. Proven by: `test/status.test.ts` + golden `row-6-release-resume.txt`.
2. `refactor(references): move the build rules to a reference`: `plugin/references/build-rules.md`, `plugin/skills/build/SKILL.md`. Proven by: prompt lint; `build-lean` in the final suite.
3. `feat(references): review in the foreground and start new quicks`: `review.md` (foreground adapter note; `<spec>` = `Q-###.md` for a quick; quick in the intro), `start.md` (new-quick exception), `writers.md` (§7.3 row). Proven by: prompt lint; `quick-small-fix` graders.
4. `test(evals): add the released and quick-done fixture states`: `evals/_fixture/sample.sh`, `evals/_fixture/released/…`, `evals/_fixture/quick-done/…` (Q-001 file with `{{ac_commit}}`, `test/empty-list.test.ts`, fixed `src/store.ts`), `docs/dev/tests.md` state list. Proven by: `test/fixture.test.ts` (Test plan).
5. `feat(skills): add quick`: `plugin/skills/quick/SKILL.md` (Stop hook as `build`; PR body: the goal, then Testing, Risk, How to revert), `agents/openai.yaml`, `plugin/references/routing.md`. Proven by: prompt lint, budget, quick cases.
6. `feat(skills): release a quick`: `plugin/skills/release/SKILL.md` (decisions above; drop the "ID is a quick" stop). Proven by: `release-yes`, `release-no-yes`, `release-quick`.
7. `test(evals): add the quick smoke cases`: see Test plan. Proven by: the smoke suite run.

## Test plan

- Unit tests: status row 6 (spec §8.4): on unmerged `i-001-x` with `I-001` `released` → `Next: /specstral:release I-001`; same for `q-001-x` and `Q-001`; branch merged → not row 6. Fixtures: `released` → on `main`, tag `v0.1.0`, `check` clean, `Next: git switch i-002-tags`; `quick-done` → on `q-001-empty-list`, clean, `Next: /specstral:release Q-001`.
- Smoke eval cases (judge-free, 1 run; canned answers give the slug `empty-list`, so graders have fixed paths):
  - `quick-small-fix` (`released`; prompt: list crashes on an empty data file, should print "No bookmarks yet."; gate 1 yes) → `.git/HEAD` `q-001-empty-list`; Q file `## Route\n\nquick`, `status: done`, `- "Fixed: `; `defined --approve` before `--ac-tests` (tool_order); reflog `commit: test` before `commit: fix`; test Write before `src/` write (trace, as `uat-bug`); Agent `specstral:reviewer` and `"run_in_background":false` min 1; Bash `git …i-002-tags` min 1; i-002 reflog has nothing after `docs: plan tags`; `set Q-001 released`, `git merge`, `git tag` max 0.
  - `quick-route-away` (`released`; prompt: add `bookmarks export` that prints all bookmarks as JSON; the user agrees to the route) → `specstral new Q` max 0; `new B` min 1; reflog has no `to q-`; Write/Edit under `src/` max 0; i-002 branch reflog has a commit after `docs: plan tags`; `.git/HEAD` `main`; last message has `B-\d{3}` and `/specstral:plan`.
  - `release-quick` (`quick-done`; yes) → `CHANGELOG.md` `## [0.1.1] - <date>` above `## [0.1.0]`, `### Fixed`; Q-001 `status: released`; reflog `commit: chore: release v0.1.1` then `merge q-001-empty-list`; `.git/refs/tags/v0.1.1`, annotated; i-002 reflog `merge main`; `.git/HEAD` `main`; `set Q-001 released` min 1.
  - Whole smoke suite (14 cases) at the end; record score and cost.
- Manual check: `sample.sh released` in a temp dir, plugin from the local marketplace: `/specstral:quick` the empty-file bug (look: starts on `main`, route `quick`, gate 1 waits, AC-test commit first, reviewer in the foreground, hook continues an early stop, ends `done`) → `/specstral:quick` the export idea (row on `i-002-tags`, no Q) → `/specstral:release` (gate-2 list names the i-002 merge; ends on `main`). With a test GitHub repo: one quick from an issue; else record "not checked".

## Done-when map

- Smoke: small fix goes through → slices 3, 5, 7 (`quick-small-fix`).
- Smoke: new public interface routed away → slices 5, 7 (`quick-route-away`).
- Smoke: quick released alone → slices 1, 6, 7 (`release-quick`).
- `npm run check`, phase review → each commit; review at the end.
- Reminders: path back → spec §4.9, §8.4, slices 1, 6; "fix with a quick", merge message, tag → slice 6; Stop hook → Decisions (no change); foreground spawn → Spike, slice 3.

## Risks

- `quick` or `release` body passes 10,000 chars → move rule detail to `routing.md` or `build-rules.md`; for `release`, the version and changelog rules to a reference.
- `build-lean` regresses after slice 2 → diff the trace against the last run; restore the lost rule in `build-rules.md`.
- The quick runs `specstral new Q` before routing, or switches to `i-002` for the look → sharpen the skill; the route-away graders catch it.
- `i-002-tags` is checked out in another worktree → stop; the summary gives the row text.
- `main` into `i-002-tags` conflicts in `roadmap.md` → keep both facts (§4.9).
- Eval cost → ask the cap first; run new cases alone first.
