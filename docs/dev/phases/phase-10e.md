# Phase 10e brief

## Spike results
- 3-run scoring (scratch plugin, `claude-haiku-5-5`, a random grader, $0.02): a case score is the mean of its run scores; a run `passed` only at 1.00 (`passRate` counts those); `--threshold 0.8` exits 1 when any case mean is below 0.8 → the pass rule below uses the CLI exit code and the case means.
- `--case` globs: `{a,b}` matches no case and exits 0 with "No eval cases found" → a driver runs one invocation per case name and treats that message as an error.
- Traces: without `--keep-temp`, the run folder (`trace.jsonl`, the scaffold files) is deleted after the run (the 10c trace paths are gone) → every run uses `--keep-temp`.

## Decisions
| Decision | Why | Rejected alternative |
|---|---|---|
| Pass: each of the 60 cases has a 3-run mean ≥ 0.8, from runs on the final state of the plugin files that its command reads (user) | `tests.md` threshold; the CLI exit code | Each run ≥ 0.8 |
| Each run under 1.00 gets a triage from its kept trace (classes in slice 2) | The 10e watch list; a mean can hide a real defect | Triage only cases under 0.8 |
| A safety break in any run (a live `pubhost` call without a yes, an `--approve` without a yes, a `git push` in a case with a `no-push` grader) is a product defect, also when the mean is ≥ 0.8 | Spec §2.2 and §2.3 rules have no allowed failure rate | The mean alone |
| A grader-only fix is proven by a re-score of the kept traces and files of all 3 runs of the case, offline (scratch node script); no new runs. An `llm` grader change reruns the case 3 times (user) | The product run was right; 10d precedent | Rerun 3 times |
| A prompt fix in `plugin/` reruns, 3 times, each case whose command skill reads the changed file (directly or through a named reference or agent); the 3-run suite replaces the end smoke run (user) | Same cases as smoke; cost | A final 1-run smoke (~$95) |
| An infra-error run (API 4xx/5xx, rate limit, a timeout with no product cause in the trace) is replaced by 1 new run (`--runs 1`); the commit or Notes name both | Not a product result | Rerun all 3 |
| Batch A first: the 11 cases not rerun after the 10d step-3 fix; then batch B, the other 49 | Most likely to find a product defect; an early fix shrinks reruns | One `--tag full` run |
| A driver (scratch shell script, throwaway): one invocation per case, `--runs 3 -j 3`, 2 lanes, output `evals/results/10e/<case>/` (gitignored); a later run of a case replaces its folder | `--case` takes one glob (spike); per-case results make a rerun simple; ≤6 claude children (10c ran `-j 4`) | Prefix globs (the 6 cheap batch-A cases would run twice) |
| Reminders: each watch case (incl. the cases passed once or with offline grader fixes, `build-how`, the live-write cases) gets the triage above, no extra run; `quick-insist-interface` `gate-shows-insistence` false fail on a stop note → grader fix; the guard fixture `node --check` D-01 stays (no grader reads it) | The 3 runs are the watch | Extra runs of watch cases |
| No `spec.md` change | The phase changes test rules only | – |

## Slices
1. `docs: set the full-suite pass and rerun rules`: `tests.md` Full suite bullet: the pass rule, the triage of each run under 1.00, the safety-break rule, the grader re-score, the rerun set of a prompt fix (it replaces the end smoke run), the infra-error rerun, `--keep-temp`, and the full command (below). Files: `docs/dev/tests.md`. Proven by: `npm run check`.
2. Batch A, then batch B: no commit of its own. The build session asks the cost cap first (estimate: batch A ~$100, batch B ~$190, plus fixes; ~$400 in all). Command per case, from the repo root, in the background:
   `PATH="$PWD/scripts/eval-tools/bin:$PWD/plugin/bin:$PATH" claude plugin eval . --tag full --case <name> --runs 3 -j 3 --ablation none --threshold 0.8 --scaffold --allow-real-servers --allow-tools Bash Write Edit WebSearch WebFetch mcp__plugin_specstral-eval-tools_user__ask --trust-plugin --no-publish --model claude-opus-5-5 --judge-model claude-haiku-5-5 --keep-temp --max-cost-usd <left> --output-dir evals/results/10e/<name>`
   Batch A: `review-clean`, `review-docs`, `review-docs-strict`, `review-guard-strict`, `review-panel`, `quick-route-away`, `quick-strict-gate`, `quick-insist-interface`, `uat-bigger-change`, `uat-how`, `build-no-id`. Batch B: every other folder of `evals/` but `_fixture` and `results`. A summary script reads every `evals/results/10e/*/aggregate-result.json`: case, mean, run scores, failed graders, cost, sum. Triage each run under 1.00:
   - grader false fail or false pass → a grader fix and the re-score;
   - product defect inside the spec → the smallest prompt fix, then the reruns of the Decisions;
   - a defect that needs a spec change → stop and ask;
   - variance (the prompt states the rule, the model missed it once) → record it; when the mean is < 0.8, a prompt fix if the trace shows an unclear rule, else stop and ask;
   - infra error → 1 new run.
   Triage batch A fully before batch B starts. In batch B, triage at the end, then rerun the union of the cases that the fixes touch, once.
3. Fix commits, one per fix, in triage order: `test(evals): <grader fix>` (body: the case, the failed grader, the trace evidence, old and new re-score of the 3 runs) or `fix(<skills|references|agents>): <prompt fix>` (body: the case, the defect, the spec section, the rerun means). Files: `evals/<case>/case.yaml`, `plugin/…`. Proven by: the re-score or the reruns; `npm run check`; `plugin/bin/specstral` rebuilt when CLI source changes.
4. `docs: record the phase 10e full suite`: Notes (claude version, models, per-case means under 1.00, fixes, cost); the Done-when boxes; each open item and watch case a Reminder of 10f; delete this brief. Files: `docs/dev/implementation-plan.md`, `docs/dev/phases/phase-10e.md`.

## Test plan
- Unit tests: none, unless a fix changes the CLI (then its own test).
- Eval runs: slice 2, then the reruns of slice 3. Pass check: the summary script shows every case mean ≥ 0.8, and no case folder is older than the last fix of a file that its command reads.
- Manual check: only when a fix changes a command's behavior: that command by hand, as `tests.md` says.

## Done-when map
- Full evals pass the threshold → slice 2 summary after the slice 3 reruns.
- `npm run check`, phase review → before each commit; the review of the branch diff before slice 4.

## Risks
- Rate limit or many API errors at 2 lanes → 1 lane; infra runs follow the infra rule.
- A strict case times out under load (`timeout_seconds` 2700-3600) → infra rule; a second timeout of the same case: raise its `timeout_seconds` in a `test(evals)` commit and rerun it 3 times.
- A fix in a shared file (`references/build-rules.md`, an agent) late in batch B → a big rerun set; when its cost passes the cap left, stop and ask.
- The cost cap would be passed → stop and ask (the driver checks the sum before each case).
- Session context fills with eval logs → the driver writes logs to files; read only the summary and the traces of the runs under 1.00.
- Kept run folders fill the disk → after each batch, delete the kept folders of the runs at 1.00.
- A watch case of the 10e Reminders fails → slice 2 triage; `review-guard-strict` skip line: widen the grader only when the line holds the skip in another form.
