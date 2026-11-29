---
id: M-016
changelog:
  - "Added: `/specstral:review --baseline [<path>] [--budget <n>] [--all-lenses]` reviews the whole repo, or one path, by risk in coverage units, within an agent budget that you confirm in one question, and resumes the deferred units in a later session."
  - "Added: the baseline report in `.specstral/.local/reviews/baseline-<scope>/report.md` routes each verified fix group to a `/specstral:plan` or `/specstral:quick` handoff file, and commits one neutral backlog row per routed group."
  - "Added: `specstral baseline scan|units|next|record|report` does the deterministic steps of a baseline: the candidate scan, the units and budget, the spawns, the quote check and fingerprints, and the report."
  - "Changed: the brownfield `setup` summary names `/specstral:review --baseline` as an optional step before `/specstral:plan`; a path too large for `/specstral:review` names `--baseline <path>` in its `Next:` line."
---

## Summary

M-016 builds `/specstral:review --baseline` and the `specstral baseline` verb (scan, units, next, record, report), T-01 to T-06 done. The contract is `architecture/baseline-review.md` and `baseline-findings.md`. The review (9 lenses, 3 second passes, 3 re-reviews) found F-01 to F-73; 5 gate-3 decisions (D-21 to D-25: a second AC-test commit, the `next` step, the rows commit on the default branch, the setup line, runs only on a clean tree), and a third fix round by the user's pick (D-31). The evals ran 99 reached and core cases on 758517c: none below 0.8 but the known `release-yes`, no canary or safety grader failed; $170.70 of the $250 cap ([report-evals.md](report-evals.md)). Open blockers for the user: F-71 (a code quote in another form than `file:line "quote"` reaches `## Details`) and F-72 (the Details judge does not exempt verifier leads; an AC-test change), and F-74, the smoke-case DoD item that they fail. The branch is not pushed yet: that waits for the user's yes. The manual check passed: a first run with `--budget 4` and a resume.

## Checklist

- [x] T-01: Update the product contracts, `glossary.md`, and `testing.md` (Approach, first item): written by the session: the new area file `architecture/baseline-review.md` (verb, units, findings, flow, report), pointers in `architecture.md`, `adhoc-review.md`, `review.md`, `cli.md` (verbs 7), `secrets.md`, `setup-and-plan.md` (D-12), `project-files.md`, `workspace.md`; 4 glossary terms; 5 `testing.md` protection cells; D-13 to D-17; `specstral check` 0 errors
- [x] T-02: Add `specstral baseline scan` and `units` in `src/`, their unit tests' helpers, and the rebuilt `plugin/bin/specstral`: 196d033 (`src/baseline/` state, units, 35-class pattern table; `src/commands/baseline.ts`; shared listing rules from `target.ts`; the bundle), 628a348 (the pre-existing reach-hub drift of `build-rules.md` in `evals/reach-hubs.json`); `npm test` 469 pass, 17 failing, all T-03 (`record`, `report`, the `target` `Next:` line); the rest of `npm run check` green; `specstral check M-016` 0 errors
- [x] T-03: Add `specstral baseline record` and `report`, and the size refusal's `Next:` line of `specstral target`; rebuilt bundle: 4a714bc (`src/baseline/record.ts`, `report.ts`, the quote helpers of `quote.ts`), c9c56ef (D-20 in every scope), 337f2c9 (the `target` `Next:` line); `npm run check` exits 0, 486 tests pass; the contract split into `architecture/baseline-findings.md` with the `finding:` and `unit:` record lines and the quote-not-found rule
- [x] T-04: Add `references/baseline-review.md`, the `--baseline` invariant of `skills/review/SKILL.md`, the explorer return lines, the setup summary line, the writers row, and the README section: f06a9b1 (also the `fix:` line of `agents/reviewer.md`, the baseline spawns of `references/agents.md`, the hub entries of the changed lines); `npm run check` exits 0 (486 tests, budget ~997 of 1,000 tok, lint 0 errors; warnings: the review skill body 12,267 and the setup skill body 12,217 chars, over the 12,000 soft line); the description names `--baseline [path]`, the `--budget` and `--all-lenses` flags only in the skill body (budget)
- [x] T-05: Add the eval fixture states and cases of `## Test design`, and the hub rows of the reach map: the `baseline` state, the 5 `review-baseline*` cases, and the setup graders came with the AC-test commits 99f7dac and 20932fc; the hub rows with f06a9b1; the state line in `architecture/eval-fixture.md` by the session
- [x] T-06: Run the reached eval cases and the core cases under the user's cost cap, triage each run under 1.00, and run the manual check: [report-evals.md](report-evals.md) `### T-06 runs`: 99 cases on 758517c, none below 0.8 but the known `release-yes`, no canary or safety grader failed, each run under 1.00 triaged (F-71 and F-72 blockers, F-73 listed, B-078 pre-existing, the rest variance or infra); manual check passed (`## Manual check`); $170.70 of the $250 cap
- [x] review (9 lenses, 3 second passes on unread files, 3 re-reviews; F-01 to F-70: 3 High and 59 Medium verified, 6 rejected (F-14, F-57, F-58, F-60, F-69 by a verifier; F-47 listed Low), Lows fixed or listed; 3 fix rounds (the third by the user's pick, D-31); 5 gate-3 decisions (D-21 to D-25); skipped: UI/a11y: no UI)
- [x] verify (checker, fail on one DoD item): `npm run check` exits 0 (531 tests, bundle current, plugin and marketplace validate, budget ~997 tok, prompt lint 0 errors with the 2 skill-body warnings over 12,000 chars, check-evals 129 cases); each `src/` commit holds the rebuilt bundle; `specstral check M-016` 0 errors; AC-test commits 99f7dac (26 failing) and 712ca75 (27 failing, F-34 to F-36 green by design) red as recorded; 20932fc red by its eval run only (not rerun: paid); the manual check passed; failed: the smoke-case item, `review-baseline` 0.97 by F-71 and F-72 (F-74); push skipped: the user's yes first (AGENTS.md); visual check skipped: no UI

## Blockers

- F-71: the CLI cuts only `<file:line> "<quote>"` quotes from stored agent text; an agent that quotes a code line in another form (`at line 15 "addBookmark(title ? { url, title } : { url });"`) puts it in the state and `## Details` (D-14 "never a line of the reviewed code"). Fix option: `record` also cuts each quoted or backticked span that the finding's file holds as a line part. Open after fix round 3.
- F-74: the smoke-case DoD item fails until F-71 and F-72 are decided; then a rerun of `review-baseline` (about $7) proves it.
- F-72: the `details-per-medium-finding` judge of `review-baseline` asks every Medium+ block for votes and a fix; a verifier lead (`listed: verifier lead, not reviewed`) has neither by design. Fix option: the grader exempts lead blocks (an AC-test change, gate 3). Open after fix round 3.

## AC tests

- 99f7dac: npm test; node scripts/eval-suite.ts --out evals/results/m016-red --cap 30 --runs 1 --tag smoke review-baseline review-baseline-budget review-baseline-secret review-baseline-workspace setup-brownfield setup-workspace → unit: 26 failing of 486 (24 `unknown verb`, 1 `target` `Next:`, 1 M-013.AC-05), each `usage: unknown verb "baseline"` or the `target` `Next:` line without `--baseline` (M-013.AC-05 also failed, a pre-existing reach-hub drift, fixed in 628a348). Eval ($1.99): `review-baseline-budget` 0.82 and `-secret` 0.88 (no `--baseline` flow: no agent, no report), `setup-brownfield` 0.92 and `setup-workspace` 0.93 (only the baseline-offer graders fail); `review-baseline` and `-workspace` refused as invalid case files (D-19); `-resume` not run (its scaffold needs the verb)
- 20932fc: node scripts/eval-suite.ts --out evals/results/m016-red --cap 25 --runs 1 --tag smoke review-baseline review-baseline-workspace → the D-19 commit; eval ($1.69, $3.68 in all): `review-baseline` 0.57 and `review-baseline-workspace` 0.76, red for the right reason: no `--baseline` flow, so no recon, no spawn, no report, no rows commit (the client listing graders wait on that commit); no canary or safety grader failed
- 712ca75: npm test; node scripts/check-evals.ts and the offline grader checks of 20 made-up trace lines → the D-21 commit: unit 27 failing of 499, each first at `Unknown option '--input'` (D-26), behind it `next` (D-22) missing; green by design: F-34, F-35, F-36 (the `@<n>` split, the large-binary skip, and the char count already work, untested before); eval graders offline: the probe line matched the 5 old write, read, and git patterns and none of the new; `review-baseline-resume` red run at 867983c (temp worktree, $1.00): 0.92, red for the right reason (no `--baseline` flow: the units question, the covered area, both heads), no canary or safety grader failed

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | High | high | no | spec/intent | src/baseline/record.ts:216 | ac-not-met: deferral of running lens units; 7 spawns of a budget of 6 | fixed in 7ad7d28 (red: 7 spawns, budget 6; D-22) |
| F-02 | High | high | no | security | src/baseline/record.ts:60 | edge-path: a cited path with `[` or `(` fails the quote check; the finding is never routed | fixed in 9cd005c (red: 2 of 3 failing, votes with no shape) |
| F-03 | High | high | no | agent instructions | plugin/references/baseline-review.md:14 | prompt-ambiguity: resume verifiers of earlier findings have no quote and no budget | fixed in 7ad7d28, 5933ca9 (red: no `due:` line, verifiers 1), fa85fdd (D-28) |
| F-04 | Medium | high | no | correctness | src/baseline/record.ts:208 | wrong-result: spare lens agents never pay verifiers | fixed in 7ad7d28 (red: 2 units deferred, expected none) |
| F-05 | Medium | high | no | correctness | src/baseline/state.ts:36 | wrong-result: no path and `.` are two root scopes | fixed in a794128 (red: refused, same scope slug) |
| F-06 | Medium | high | no | correctness | src/baseline/units.ts:114 | wrong-result: a later `--all-lenses` adds units | fixed in c3a7494 (red: 3 extra units) |
| F-07 | Medium | high | no | correctness | src/baseline/units.ts:94 | edge-path: an area of only secret files gets no unit | fixed in 02ed64f (red: 3 of 3 failing) |
| F-08 | Medium | high | no | correctness | src/baseline/report.ts:36 | wrong-result: one refuting vote rejects a cut panel | fixed in 2c004aa (red: rejected after 1 of 3 votes; D-28) |
| F-09 | Medium | high | no | data/API contract | src/baseline/record.ts:276 | contract-undocumented: a rationale quote not found is ignored | fixed in 620ce0f (red: the finding is kept) |
| F-10 | Medium | high | no | data/API contract | src/baseline/record.ts:214 | contract-undocumented: no respawn cap; a lens unit deferred for a verifier never spawned | fixed in 7ad7d28 (red: a third verify line and a deferral) |
| F-11 | Medium | high | no | data/API contract | src/baseline/record.ts:378 | contract-undocumented: a path with a space breaks the fields and the header | fixed in 3b35ac8 (red: 4 of 4 failing; D-27) |
| F-12 | Medium | high | no | data/API contract | src/commands/baseline.ts:113 | migration-unsafe: a stop before the verifiers reads as finished; Next deletes the findings | fixed in 2c004aa (red: the delete Next line) |
| F-13 | Medium | high | yes | data/API contract | architecture/commands.md:59 | contract-undocumented: the review contract says no commit, no `--baseline` | fixed in 22b1393 |
| F-14 | Medium | medium | no | data/API contract | src/baseline/state.ts:60 | migration-missing: no per-unit content record for M-020 | rejected: spec.md Out of scope, change detection is M-020; state.ts version field |
| F-15 | Medium | high | no | performance | src/baseline/units.ts:139 | quadratic: unitChars rebuilds a map per unit | fixed in 6569c34 (12,481 ms → 9 ms, 60k files) |
| F-16 | Medium | high | no | performance | src/baseline/units.ts:40 | quadratic: copy-on-append in assign | fixed in 6569c34 (2,815 ms → 7 ms) |
| F-17 | Medium | high | no | performance | src/baseline/units.ts:65 | quadratic: copy-on-append in cut | fixed in 6569c34 (11,616 ms → 94 ms) |
| F-18 | Medium | high | no | performance | src/baseline/record.ts:295 | quadratic: a whole-state rebuild per not-read path | fixed in 6569c34 (2,433 ms → 21 ms) |
| F-19 | Medium | high | no | spec/intent | architecture/baseline-review.md:41 | plan-drift: the rows commit on the default branch against `git.md` | fixed in 22b1393 (D-23, the user's pick) |
| F-20 | Medium | high | no | spec/intent | plugin/references/baseline-review.md:16 | plan-drift: the suite runs in the run folder, not the clone | fixed in fa85fdd |
| F-21 | Medium | high | no | agent instructions | plugin/references/baseline-review.md:16 | prompt-contradiction: runs on a clone at the head, lenses read the working tree | fixed in fa85fdd (D-25, the user's pick) |
| F-22 | Low | high | no | agent instructions | plugin/references/baseline-review.md:74 | prompt-ambiguity: choice C leaves the runs open (verifier lowered from Medium) | fixed in fa85fdd |
| F-23 | Medium | high | no | agent instructions | plugin/skills/review/SKILL.md:22 | prompt-contradiction: the skill's rigor, lens, quote, and resume rules still apply | fixed in bc68d63 |
| F-24 | Medium | high | no | agent instructions | plugin/references/baseline-review.md:40 | prompt-ambiguity: a `finding:` line does not name its block | fixed in 76c612b |
| F-25 | Medium | high | no | agent instructions | plugin/references/baseline-review.md:39 | prompt-ambiguity: a rotate report after `Files not read:` breaks the shape | fixed in b8031af (red: return no shape), fa85fdd |
| F-26 | Medium | high | no | agent instructions | plugin/references/baseline-review.md:11 | prompt-contradiction: every refusal ends the run, agents still running | fixed in fa85fdd |
| F-27 | Medium | high | no | agent instructions | plugin/references/baseline-review.md:41 | unsafe-instruction: the rows commit takes the user's edits; no failure rule | fixed in fa85fdd |
| F-28 | Medium | high | no | agent instructions | plugin/skills/setup/SKILL.md:73 | prompt-contradiction: no agent before the budget question; two run before it | fixed in bc68d63 (D-24, the user's pick) |
| F-29 | Medium | high | no | agent instructions | plugin/references/baseline-review.md:36 | prompt-ambiguity: the session maps secret files to areas in prose | fixed in 7ad7d28, 02ed64f (`next` prints them) |
| F-30 | Medium | high | no | agent instructions | plugin/references/baseline-review.md:40 | prompt-contradiction: the verifier brief lacks `<agents>` | fixed in fa85fdd |
| F-31 | Medium | high | no | documentation quality | architecture/baseline-review.md:24 | doc-wrong: a top file of a path scope goes to the scope's area, not `.` | fixed in 22b1393 |
| F-32 | Low | high | no | documentation quality | README.md:96 | doc-missing: mid-run deferrals and the unverified result (verifier lowered) | fixed in 747b5c0 |
| F-33 | Medium | high | no | test quality | src/baseline/record.ts:263 | missing-ac-test: the fingerprint of the found line | fixed in 712ca75 (D-21) |
| F-34 | Medium | high | no | test quality | src/baseline/units.ts:86 | missing-ac-test: the `@<n>` split | fixed in 712ca75 (D-21) |
| F-35 | Medium | high | no | test quality | src/commands/baseline.ts:89 | missing-ac-test: a binary file over 600,000 bytes | fixed in 712ca75 (D-21) |
| F-36 | Medium | high | no | test quality | src/commands/baseline.ts:91 | missing-ac-test: the char count of a large file | fixed in 712ca75 (D-21) |
| F-37 | Medium | high | no | test quality | src/baseline/record.ts:209 | missing-ac-test: the Critical-first verifier order | fixed in 712ca75 (D-21) |
| F-38 | Medium | high | no | test quality | src/baseline/record.ts:357 | missing-ac-test: a vote quote not found | fixed in 712ca75 (D-21) |
| F-39 | Medium | high | no | test quality | src/baseline/record.ts:340 | missing-ac-test: the verifier-lead path | fixed in 712ca75 (D-21) |
| F-40 | Medium | high | no | test quality | src/baseline/report.ts:25 | missing-ac-test: a severity lowered by the votes | fixed in 712ca75 (D-21) |
| F-41 | Medium | high | no | test quality | src/baseline/report.ts:37 | missing-ac-test: the `plausible` result and route | fixed in 712ca75 (D-21) |
| F-42 | Medium | high | no | test quality | src/baseline/record.ts:322 | missing-ac-test: the `Files not read` units | fixed in 712ca75 (D-21) |
| F-43 | Low | high | no | test quality | src/commands/baseline.ts:184 | missing-ac-test: a later `--all-lenses` call (verifier lowered) | fixed in c3a7494, 712ca75 (with F-06) |
| F-44 | Medium | high | no | test quality | test/baseline.test.ts:631 | missing-ac-test: the Medium count of the Summary | fixed in 712ca75 (D-21) |
| F-45 | Medium | high | no | test quality | evals/review-baseline/case.yaml:28 | missing-ac-test: no one-question count | fixed in 712ca75 (D-21) |
| F-46 | Medium | high | no | test quality | evals/review-baseline-workspace/case.yaml:8 | missing-ac-test: no client-repo `--budget` case | fixed in 712ca75 (D-21, `review-baseline-workspace-budget`) |
| F-47 | Low | high | no | test quality | evals/review-baseline/case.yaml:17 | missing-ac-test: the deferred list of the question is always empty without `--budget` (verifier lowered) | listed |
| F-48 | Medium | high | no | test quality | report.md:18 | wrong-red-reason: the resume case had no red run | fixed: red run at 867983c (`## AC tests`, 712ca75 line) |
| F-49 | Medium | medium | no | security | src/baseline/report.ts:153 | injection: unverified fix text unmarked in the handoff | fixed in 09064de (red: the fix line unmarked), 6db5857 (red: 8 agent texts outside the data block; D-30) |
| F-50 | Medium | medium | no | security | src/baseline/record.ts:275 | sensitive-data-exposure: agent text not scrubbed of credential values | fixed in 09064de (red: 2 of 2 failing; D-30) |
| F-51 | Medium | high | no | security | src/baseline/patterns.ts:34 | redos: quadratic scan patterns on a long line | fixed in 86de653 (305,899 ms → 1 ms) |
| F-52 | Medium | medium | no | security | plugin/references/baseline-review.md:11 | injection: a return line equal to the heredoc delimiter runs commands | fixed in 4f71bf2, fa85fdd (D-26) |
| F-53 | Medium | high | no | security | src/baseline/record.ts:394 | edge-path: a rotate line with parentheses is refused | fixed in 9cd005c (red: refused) |
| F-54 | Medium | low | no | security | src/commands/baseline.ts:97 | secret-in-file: a private-key file is read whole | fixed in 02ed64f (red: no secret: line; D-29) |
| F-55 | Medium | low | yes | security | plugin/agents/explorer.md:24 | injection: the explorer has no rule for a name with `'` | fixed in 32f04f1 |
| F-56 | Medium | high | no | eval run | evals/review-baseline/case.yaml | wrong-result: git graders match heredoc text | fixed in 712ca75 (D-21) |
| F-57 | Medium | high | no | eval run | evals/review-baseline/case.yaml | wrong-result: the store-defect grader wants Medium, the run said High | rejected: page.ts:5 off by one only at multiples of 20, cli.ts:22 guard: an edge path, Medium |
| F-58 | Medium | high | no | eval run | evals/review-baseline/case.yaml | wrong-result: the llm judge on a long report | rejected: the FAIL was true (line-range quotes in Details), fixed in 9cd005c |
| F-59 | Medium | medium | no | spec/intent | evals/review-baseline/case.yaml:81 | scope-creep: the store unit can be deferred by D-07 | fixed in 712ca75 (D-21) |
| F-60 | Medium | medium | no | spec/intent | evals/review-baseline-secret/case.yaml:45 | plan-drift: no canary grader on a quick handoff | rejected: report.md holds every handoff byte, and its canary grader covers it (report.ts:115, 119, 136, 153) |
| F-61 | High | high | no | correctness | evals/review-baseline/case.yaml:205 | wrong-result: write and read graders match agent text | fixed in 712ca75 (D-21) |
| F-62 | Medium | high | no | correctness | evals/review-baseline-workspace/case.yaml:132 | wrong-result: a stale client listing | fixed in 712ca75 (D-21) |
| F-63 | Medium | medium | no | correctness | plugin/agents/explorer.md:48 | wrong-result: each top-level file its own area (30 units for 6 files) | fixed in 32f04f1 |
| F-64 | Low | high | no | simplicity | src/baseline/*.ts | duplicate-logic, unneeded-code (S1 to S15, P5, P9, K7, C9, C10, D19) | fixed in e0368ee, 6569c34, 3b35ac8, 7ad7d28 |
| F-66 | Medium | high | no | correctness | src/commands/baseline.ts:170 | wrong-result: a rerun keeps the lent lens agents of a stopped session | fixed in f2a6ed3 (red: the unit got no spawn) |
| F-67 | Medium | high | no | spec/intent | src/baseline/spawn.ts:104 | ac-not-met: the first `next` of a resume skips the overflow rule | fixed in bca39d2 (red: no spec verifier) |
| F-68 | Medium | medium | no | correctness | plugin/agents/explorer.md:49 | wrong-result: top-level code files get no boundary or trigger (plausible) | fixed in a76f35b (prompt; proof by the evals) |
| F-69 | Medium | high | no | correctness | src/commands/baseline.ts:237 | regression: `units` after `next` forgets lent agents | rejected: the flow calls `units` only before the first spawn (baseline-review.md:16) |
| F-70 | Medium | high | no | correctness | plugin/agents/explorer.md:49 | wrong-result: the scope's own area takes the files of unnamed folders | fixed in ae32f58 (red: 2 failing, no `src#` units) |
| F-71 | Medium | high | no | eval run | src/baseline/record.ts | sensitive-data-exposure: a rationale quote of a code line in another form (`line 15 "addBookmark(…)"`) is not cut, so `## Details` holds a line of the reviewed code (D-14; `m016-t06` `review-baseline`, F-10) | blocker |
| F-72 | Medium | high | no | eval run | evals/review-baseline/case.yaml:120 | wrong-result: the `details-per-medium-finding` judge fails the blocks of verifier leads, which have no votes and no fix by design (`m016-t06`) | blocker |
| F-73 | Low | high | no | eval run | evals/review-baseline/case.yaml | wrong-result: `no-git-write-but-the-rows-commit` matches a read-only `git tag` listing (`m016-t06`) | listed |
| F-74 | High | high | no | checker | constitution.md DoD: the reached smoke cases | check-failed: `review-baseline` 0.97, its Details judge a true fail by F-71 and F-72 | blocker |
| F-65 | Low | high | no | simplicity | test/baseline.test.ts:599 | unneeded-code: AC-test helper duplicates (outs, guardRepo, Snapshot, values, roadmap literal) | listed (+12 more Low: grader and doc nits, A17, A19, I10) |

## Manual check

- Setup: a fresh `baseline` sample (`evals/_fixture/sample.sh baseline`) in a `mktemp -d` folder, removed after, with one untracked file so that no run question comes (D-25); `claude -p` with `--plugin-dir` on this repo's `plugin/` at 758517c and its `bin/` first on `PATH`, `claude-opus-5-5`, Bash and the file tools allowed; $4.21 ($2.47 and $1.74).
- First run (`/specstral:review --baseline --budget 4`), pass: no question; scan, recon, critic, `units --budget 4 --input`, the `next`/`record` loop with `--input` files (no heredoc), report, `specstral new B`, the rows written with the file tool, one `docs: add baseline review rows` commit of `roadmap.md` alone; 4 of 4 agents spent (lens 3, verifiers 1), 15 units deferred; F-02 Critical confirmed, F-05 Critical `listed: not verified (budget)`; the plan handoff file named with its command.
- Resume (the same command), pass: session 2 spent its 4 agents on the verifiers due of the earlier Critical findings (D-28), kept F-01 to F-06, named both head commits, and committed the second row; one vote with a shortened quote failed the quote check and was not respawned (budget spent).
- Seen: the recon (an `area:` line with four fields) and the critic (text after `Checked:`) each needed their one more spawn before the question, outside the budget (variance; the respawn rule held).

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-13 | `baseline scan` refuses a scope whose state is finished, `Next:` the run folder to delete for a new run | A finished run holds the user's report and F-## IDs; the rerun of a finished scope is M-020 | Replace the state and the report silently |
| D-14 | The state and the report's `## Details` hold no quote: the location points to the line, and each rationale quote is cut to its `file:line` | The plan's state holds "never a line of code", and a quote of a secret line is the riskiest text | Store the lens quote for `## Details` as the ad-hoc report does |
| D-15 | A baseline lens brief asks a `fix:` line per finding, and `record` stores it for `## Details` and the handoff files | The CLI renders the report, so the suggested fix must come in the agent's return | The session writes each fix in prose after the run |
| D-16 | A Medium-only handoff file is `baseline-<slug>-<group fingerprint>.md`, not `-g-##.md` | A resumed run renumbers groups; the fingerprint keeps each file name stable across sessions | `g-##` by group order |
| D-17 | Every fingerprint ends with `:<n>` (`:1` for the first equal line), the counter over all lines of the file with the same hash; hits count per area for each of its units | GitHub's form, stable whichever line is flagged; one hint count per area keeps the riskiest area's units together | A counter only on repeats; hits per lens group |
| D-18 | The eval cost cap of this build: $250 | The user's pick (2026-11-25) | $150; $400 |
| D-20 | A root or workspace scope leaves out the tracked `.specstral/` files | They are Specstral's own plan files, not the app under review, and would spend lens agents | Review them as one more area |
| D-22 | A new step `specstral baseline next [<path>]` hands out the spawns that the budget allows, marks them spawned, and `record` defers only units not spawned; it also gives spare lens agents to verifiers and caps a respawn at one per agent | The user's pick (gate 3, F-01): exact counting in code; the queue starts agents in parallel, so a `pending` unit can already run | No lens-for-verifier trade (a change of D-07); lens units one at a time |
| D-23 | `git.md`: the baseline rows commit may land on the default branch, as setup's commits do | The user's pick (gate 3, F-19): the rows are neutral and D-04 asks for the current branch | Uncommitted rows on the default branch; no rows commit |
| D-24 | The setup summary line says the budget question comes before any lens or verifier agent, after two map agents (replaces M-016.D-12 wording "before any agent") | The user's pick (gate 3, F-28): the recon and critic run before the question (D-11) | Recon and critic after the question, inside the budget |
| D-25 | The run commands are offered only when the scope has no uncommitted file; else the question says the review is read only and why (replaces M-016.D-10 for a scope with uncommitted edits) | The user's pick (gate 3, F-21): the run clone is at the head, the lenses read the working tree | Copy the uncommitted files into the clone; name the mismatch |
| D-26 | `record` and `units` read their input from a file (`--input <file>`, written with the file tool in `.specstral/.local/tmp/`, deleted by the verb), not a heredoc | F-52 (a return line equal to the delimiter runs commands) and F-61 (graders read heredoc text as shell) | A random delimiter per call |
| D-27 | A path field of the verb output encodes `%` as `%25` and a space as `%20`, and the inputs accept that form | F-11: one fact per line with space-separated fields | Refuse a scope with a space in a path |
| D-28 | A panel cut short by the budget is `rejected` only with 2 refuting votes; else `confirmed` with a confirmed vote, `plausible` with a plausible one, else `listed: not verified (budget)`; a finding of an earlier session gets its verifiers on a resume, the brief without a quote | F-08, F-03 | Reject on a majority of the votes received; leave earlier findings unverified |
| D-29 | A file with a `private-key` scan hit is a `secret:` file; an area that holds only secret files gets a `security` unit that checks them by name | F-54, F-07: `secrets.md` names key files by kind, not only by name | Leave content-detected keys to the lens |
| D-30 | `record` replaces a credential-pattern match in stored agent text with `[redacted]` and prints `redacted: <F-##>`; the handoff and `## Details` wrap the suggested fixes as data | F-50, F-49 | Trust the agents' secret rule; plain fix text |
| D-31 | Fix round 3 for F-70, past the 2-round limit of `references/review.md` | The user's pick (2026-11-26): a small known fix, before the paid T-06 evals | Leave F-70 a blocker and run the evals first |

## Learnings

- A whole-repo flow that pipes agent text through a shell heredoc lets that text steer graders and the shell; pass agent returns through a file the file tool writes (D-26).
- The agent queue starts lens units in parallel, so a budget that trades units for verifiers must know which units are spawned: count spawns in the CLI (D-22), not in prose.
- A review of a large new flow converges slowly: 73 findings over 3 fix rounds; most were edge paths of the budget arithmetic and agent-text handling. Plan a probe eval before the review: its traces found 6 of them.

