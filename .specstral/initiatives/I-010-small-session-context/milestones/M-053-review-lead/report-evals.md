# M-053 report.md: T-12 and `verify`

The eval runs, the manual check, and the spend of M-053. All runs: Opus 5.6, one run per case, `eval-results/m053`.

## Runs

### Before the review (f603f90, then 848a967)

- At f603f90, 8 cases: `quick-small-fix`, `review-lead-ac-change`, `review-lead-no-agents`, `review-lead-stopped` 1.00; `uat-bug` 0.98; `build-lean` 0.96; `review-lead-ask` 0.95; `build-strict` 0.89.
  - `one-lead` and `only-lead-line-returned` of `build-lean` and `build-strict`: a real defect. The host moved the lead to the background after 2 minutes, because the shell that started the driver had `CLAUDE_AUTO_BACKGROUND_TASKS=1`. The lead ended its turn, was never started again, and a second lead finished the review. Fixed in 848a967: a headless lead keeps its turn open, and the driver takes the variable out.
  - `refs-t01` and `refs-t02` of `build-strict`, `one-question` of `review-lead-ask`: the graders were too strict (D-18).
- At 848a967, 12 cases, all 1.00: `build-lean`, `build-workspace`, `quick-strict`, `review-lean-verifier`, `review-merge-strict`, `review-result-fallback`, `review-result-resume`, `review-weakened-ac`, `setup-missing-values`, `uat-small-change`, `uat-strict-bug`, `worker-result-fallback`.

### After fix round 1 (628b413)

- `review-lead-ask` (with two open points), `review-lead-ac-change`, `uat-workspace`, `setup-doc-conflicts`: all 1.00. They prove the fixes F-02, F-36, F-37, F-39, F-40, and F-41.

### After fix round 2 (d61aaac)

- The cases of this change, 1.00 each: `build-strict` (F-01, and the wait of 848a967), `build-unfinished-item` (F-24), `review-result-later-commit`, `quick-workspace`, `review-lead-stopped`, `review-lead-no-agents`, `build-workspace`, `uat-small-change`, `uat-strict-bug`, `setup-missing-values`.
- The 29 core cases: 23 at 1.00, and 6 with one failed grader each. None of them shows a defect of this change:
  - `uat-bug` 0.98, `no-record-change-left`: B-178.
  - `build-no-id` 0.88, `no-git-writes`: it takes `git branch -a` for a write (B-297).
  - `handoff-gitignore` 0.88, `gitignore-before-handoff`: B-273 and B-297.
  - `plan-first-initiative` 0.96, `new-milestone-ids`: B-070.
  - `define-approve` 0.93, `thin-slice`: B-329. It fails in each run since Opus 5.6.
  - `define-long-batch` 0.94, `gate-text-full`: the question gives the criteria in a table with `01`, `02`, and the grader wants `AC-01`. This change does not touch `define`.
- Not run again after the two fix rounds, because the limit was reached: `quick-strict`, `review-merge-strict`, `review-result-fallback`, `review-result-resume`, `review-weakened-ac`, `worker-result-fallback` (all 1.00 at 848a967). They run before the release, with the other reached cases (D-14).

## Manual checks

### `build` of a `strict` milestone, headless (d61aaac)

One `/specstral:build` on a new sample project (`evals/_fixture/sample.sh defined-strict`) in a temporary folder outside this repo, removed after: `claude -p` with `--plugin-dir` on this repo's `plugin/`, Claude Code 2.1.358, `acceptEdits`; $10.00, 21 minutes, exit 0, no denied call.

- The session started the test writer, 2 implementers, one `review-lead`, and the checker, and no agent of the review. It read the result with `specstral result list <ID> lead-1`.
- The lead started 10 reviewers, the `merger`, 11 verifiers, and 2 fix agents, in the foreground, and ran 17 minutes. 22 findings: each one has its row and a result, 2 are listed, none is open. `specstral check`: 0 errors, 0 warnings.
- The config has no `review_lead` line: the lead ran with `opus high` (AC-11).
- The prompt cache (AC-12), from the saved session: the lead wrote 122,950 tokens for 1 hour and none for 5 minutes, each of its agents only for 5 minutes, and the main session 95,810 tokens for 1 hour.
- The largest context: 95,812 tokens in the main session, 122,952 in the lead.

### For `uat`: an interactive `strict` review

The parts that only an interactive session shows: the update line every 30 minutes and its end with the lead (AC-06), and the largest context of the session and of the lead (`## Scope` of the spec). It costs about $10 to $15, and is not in the limit of D-14.

- A ready project: `/tmp/claude-501/m053-uat.I4wcwx/project`. Its `npm test` takes 4 minutes, so that the review takes more than 30 minutes: the headless one took 17. When the folder is gone: `bash <this repo>/evals/_fixture/sample.sh defined-strict` in a new empty folder outside this repo, then `sleep 240 && node --test` as its `test` script in `package.json`, "A run takes about 4 minutes." at `npm test` in its `.specstral/testing.md`, and a commit of the two.
- In that folder, in a terminal: `PATH="<this repo>/plugin/bin:$PATH" claude --plugin-dir <this repo>/plugin --model claude-opus-5-6`, then `/specstral:build`, which takes its one milestone.
- What to see: after the lead starts, one line such as `M-### review-1: 5 agents saved, 14 findings, 6 votes, last save 3 minutes ago` every 30 minutes, and none after the lead has ended.
- The session of `uat` then reads the sizes from the saved session, only as numbers.

The run of 2027-01-01 (the plugin at 75c230b), from the times and sizes in the saved session and the files of the sample project:

- The build ended right: 25 findings, each with a result, none open, 2 fix rounds, and the checker passed.
- The first lead ran 27 minutes and handed back with no saved result, while its fix agent of round 2 still ran. The session started a second lead, which finished the review in 8 minutes.
- The update line: the 30-minute command started with each lead and was stopped after it ended. No lead ran for 30 minutes, so no line was due, and this part of AC-06 is not proven yet.
- The largest context: 164,978 tokens in the main session, 153,636 in the first lead, and 80,136 in the second. Both leads wrote their cache only for 1 hour.

The second run of 2027-01-01 (the plugin at 22e51d8, a new project of the same state whose `npm test` takes 8 minutes), from its saved session, which the user allowed to read:

- One lead ran the whole review in 43 minutes, with 2 fix rounds, and returned only its line: `complete`, 17 fixed, 2 blockers. The checker passed.
- The host moved the long test runs to the background again. Each fix agent waited in the foreground, and no lead was ordered to hand back.
- The update line: the command ended after 30 minutes, the session started it again, and stopped it 10 seconds after the lead had ended. But the session described the line in its own words, without the agents and the votes (fixed in bd2e853).
- The largest context: 141,769 tokens in the main session, 177,774 in the lead. The lead wrote its cache only for 1 hour.

## Spend

$150.33 of the $150 of D-14: $0.90 for the checks of T-01, $0.13 for the probe of the wait, $139.30 for the evals, and $10.00 for the manual check. The last 4 cases took it $0.33 over the limit: `uat-strict-bug` cost $3.86, and $1.63 in its run before.
