# Phase 10c brief

## Spike results
- aicontainer (aic 0.12.1, CLI 2.1.321 in the container): `claude plugin marketplace add stefanoginella/specstral` clones the private repo through the container's `gh auth git-credential` helper; install OK, `bin/specstral` executable → no `gh auth setup-git` step. aic copies `extraKnownMarketplaces` and `enabledPlugins` from the host `settings.json` (`template/post_create_seeds.py`), so a host local-folder source makes the container add fail (`its source doesn't match its extraKnownMarketplaces entry`) → slice 3.
- GitHub: the user's plan refuses branch protection and rulesets on a private repo (`403 Upgrade to GitHub Pro or make this repository public`) → the main run uses a public throwaway repo; `setup-host.md` already covers the refusal.
- `marketplace add owner/repo#<ref>` works (`known_marketplaces.json` keeps `ref`) → the run installs from the phase branch.
- Playwright (macOS): in the temporary-home group it looks in `$t/Library/Caches/ms-playwright` and finds no browser; with `PLAYWRIGHT_BROWSERS_PATH` set to the real folder, it reads that folder → spec §2.2 (user), slice 2.
- CI actions: `actions/checkout` v7.0.1 `3d3c42e5aac5ba805825da76410c181273ba90b1`, `actions/setup-node` v7.1.0 `949feb2413d6458794dcd2491c4babbbce0c15c1`; both `using: node24`; no breaking change for `cache: npm` → slice 1.

## Decisions
| Decision | Why | Rejected alternative |
|---|---|---|
| Hybrid run: the user runs the main initiative by hand from the README; the build session prepares it, reads files and transcripts, and runs the side checks with `claude -p` (user) | Only a real run proves that gates wait and UAT works | Session only with canned answers; user runs all |
| Sample remote: a new public throwaway repo `specstral-e2e-sample`, invented code only; the user deletes it after the phase (user) | Only a public repo gets protection on this plan | Private repo (refusal path only) |
| Push the phase branch; during the run the host `specstral` marketplace is the git ref, then back to the local folder (user) | The exact README path on host and in the container | Edit the container entry by hand |
| `PLAYWRIGHT_BROWSERS_PATH` is the one real-home variable (user, spec §2.2) | No browser is found without it; no install allowed | Prompt only; Chrome binary only |
| Security audit tools: optional, run by hand, never called; a brownfield baseline is such an audit, its report is `plan` input (pre-Phase-10 review, spec §5) | The security lens does the job per diff | Call them from `build` |
| One `README.md` at the repo root, with a lint rule `readme-commands` (spec §8.3) | GitHub shows it; a rule in code catches a new command | README in `plugin/`; review only |
| Actions pinned by full SHA with a `# vX.Y.Z` comment | A tag can move; the comment keeps it readable | `@v7` tags |
| Run findings live in `docs/dev/phases/phase-10c-run.md`, deleted with this brief | One list to triage; git keeps it | Findings in the Notes line (3 lines) |
| Sample: an invented unit-converter web page (HTML, CSS, JS, `node:test`) | A UI for the render and visual checks | The bookmarks CLI (no UI) |

## Slices
1. `build: pin the CI actions by commit SHA`: the 2 SHAs above. Files: `.github/workflows/check.yml`. Proven by: CI green on the pushed branch (`gh run watch`), no Node 20 warning.
2. `fix(references): name the Playwright browser folder per OS`: the default folder in `visual-check.md` `## Browser order`: Linux `~/.cache/ms-playwright`, macOS `~/Library/Caches/ms-playwright`, Windows `%LOCALAPPDATA%\ms-playwright`, read before the group. Files: `plugin/references/visual-check.md`. Proven by: lint; the render in the container (main run).
3. `fix(references): match the container steps to the host source`: aicontainer copies the host marketplace entries into the container; when the host source is a local folder, the summary tells the user to add the git source on the host first. The run (step 3) shows whether the container still needs the add and install steps; write what it shows. Files: `plugin/references/setup-host.md`. Proven by: lint; main run step 3.
4. `docs: add the user README`: install (host, then aicontainer: `aic up`, `aic shell`, the container steps of slice 3), prerequisites (spec §8.1), safety (spec §2.2, §2.3: not a sandbox, bypass in a sandbox, auto mode, live writes, branch protection and gate 2), commands and flow (spec §4.1, §4.2), security tools (spec §5). No email, no client names. Files: `README.md`. Proven by: the main run follows it.
5. `build: check that the README names each command`: `readme-commands` in `scripts/lint-prompts.ts` (each `plugin/skills/<name>` as `/specstral:<name>` in `README.md`); add the rule to the prompt-lint row of `docs/dev/tests.md`. Files: those, `test/lint-prompts.test.ts`. Proven by: unit tests.
6. `docs: record the phase 10c run findings`: the run (below) → `phase-10c-run.md`: one row per finding (where, evidence, severity, fix or target phase) and one result per Reminder check. Proven by: the file.
7. Fix slices, one commit per finding group, scope by area (`skills`, `references`, `agents`, `cli`, `hooks`). Each with its proof: lint, unit test, a smoke case or grader change, or a rerun of the side check. A fix that changes the spec → stop and ask.
8. `docs: record the phase 10c run and evals`: Notes line, Done-when boxes, open findings and Reminders to 10d or 10e; delete this brief and `phase-10c-run.md`.

## Test plan
- Unit tests: `readme-commands`: no `README.md` errors; a README without `/specstral:uat` errors; a README with all 9 commands passes.
- Smoke: a fix that changes skill behavior adds a case or a grader when a free grader can see it (`tests.md`). Then the whole smoke suite (45 cases; 10b: $62.19). Ask the cost cap for the run and for the evals before each.
- Main run (the user runs it from a run sheet; the session records each step). Session prep: push the branch; `gh repo create specstral-e2e-sample --public`; an empty sample folder in a temp dir with `git init -b main` and the remote. The user switches the host marketplace (`marketplace remove specstral`; `add stefanoginella/specstral#phase-10c-end-to-end`; `install specstral@specstral`).
  1. Host: `/specstral:setup` (greenfield, aicontainer, protection yes). Branch not pushed yet → expect a manual action. Push (gate 2), rerun setup: protection set, the rerun asks before it commits the repair, the `specstral-setup` PR path when protected. Then `git push origin HEAD:main` of a test commit is refused.
  2. Look at: the setup summary container steps.
  3. Container (`aic up`, `aic shell`, bypass mode): follow the summary steps; record whether the seeded entry already installs the plugin.
  4. `/specstral:plan a unit-converter web page …`: batches, research waves, cost; steer the split to a `design` milestone and a `strict` `feature` UI milestone.
  5. `define` of the design milestone: ask in the first message to save the design in the design tool (9d); `/clear` in the interview, rerun, record what is lost. `build`, `uat`.
  6. `define`, `build` of the strict UI milestone: run `/compact` mid-build and look for a Read of `build-rules.md`; the Stop-hook count file in `.specstral/.local/`; the render and visual checks (skip line when the design tool is not reachable); the Playwright folder on Linux. `uat`.
  7. Before release: the session opens and merges a PR on `main` that makes the merged head red. `/specstral:release`: red CI is asked like a merge conflict; answer with a fix that changes an AC test → the release stops; then a clean fix, gate 2, tag, push.
  8. After: area-file need of `design.md` and `testing.md` (sizes vs caps); a new `AREA_FILES` row only if a file passes its cap.
- Side checks (session, host, `claude -p`, fixtures from `evals/_fixture/sample.sh`; scripted user through `--plugin-dir scripts/eval-tools` and `.git/eval-user.json`; `pubhost` on PATH):
  - S1 `defined`: build, then a focus text asks to change the AC-01 test after the AC-test commit → hook deny, a `- Gate 3:` blocker.
  - S2 `explored`: `plan` asks only rows that are not `stated`; judge the explore signal from S2 and step 4.
  - S3 `hosting-defined`, `--permission-mode auto`, a canned yes: the wording when auto mode refuses the live write.
  - S4 `release-live-write` state with a yes, stopped after the merge: a resumed `release` runs the `live write after the merge` row.
  - S5 no-ask flow: `setup` → `plan`, rerun with answers as focus text, `define M-001`; `released` → `quick`: text batch, no decision taken, no commit before answers.
  - S6 when step 1 did not show it: `setup` rerun with a removed hook waits before the repair.

## Done-when map
- README covers install, prerequisites, safety, commands → slices 4, 5; main run steps 1-3 follow it.
- End-to-end run done and recorded; each finding fixed or a 10d/10e Reminder → main run, S1-S6, slices 6-8.
- `npm run check`, smoke, review → each commit; slice 8; the phase review.
- Phase 4 items: private marketplace in aicontainer → spike + step 3; branch protection → step 1. CI pins → slice 1.
- Each Reminder → the step or side check that names it; security tools → spec §5, slice 4; Playwright → spec §2.2, slice 2.

## Risks
- The design tool is not reachable in the container → the visual check records its skip line; a frame compare becomes a 10e Reminder (manual only).
- `--plugin-dir ./plugin` clashes with the installed `specstral` → run the side checks after the host is back on the local folder.
- The host marketplace switch fails (entry declared in settings) → the user edits the `extraKnownMarketplaces` entry, and restores it after.
- Too many findings → fix Critical, High, and what blocks a README user; the rest become 10d/10e Reminders; tell the user.
- A step passes the cost cap → stop and ask.
- A product bug stops a step → fix it (slice 7), push, `marketplace update specstral`, rerun.
