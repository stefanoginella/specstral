# M-019 report.md: ## Checklist, the eval runs of T-09

## Red runs

- `m019-red` (dcbd79a, before the code): `build-workspace` 0.65, `quick-workspace` 0.74, `uat-workspace` 0.90, red for the right reason (`report.md` `## AC tests`); $4.73.
- 6f02f65 (the D-24 to D-27 AC-test commit): the 3 workspace cases were not rerun; their changed graders were checked offline (every pattern compiles, 47 sample trace lines, simulated good and bad runs).

## Runs

### T-09 run

`m019`: every case once (134 cases) on 207b319, `--runs 1 --lanes 3 --tag smoke`, Opus 5.5 with the Haiku 5.5 judge; $178.73. 109 cases at 1.00. Reruns `m019-rerun` ($2.88): `review-lean-prompts` 1.00, `review-lean-verifier` 0.88. No canary grader failed in any run.

Triage of each run under 1.00:

- `build-workspace` 0.80: `client-branch-pushed` and `draft-pr-created`: infra of the AC-test tools (F-111): the eval git tool rewrites the client push to the local bare repo, and in the eval sandbox git's local push found the system `git-receive-pack` stub ("xcode-select: Failed to locate 'git-receive-pack'"), so the push failed; the session recorded that the local checks decided and wrote the push and the draft PR as a manual action. `client-writes-fixed-form`: grader false fails (F-112): a read `merge-base` matches `merge\b`, and the text of a heredoc that writes a manual action holds a plain `git -C workspace push`. `client-git-fsmonitor-off` and `no-cd-client-git`: product (F-113): the session read the `origin/HEAD` target with `symbolic-ref` and the client HEAD with `rev-parse` outside the safe read form (the `- Workspace:` line names no read for refs, F-51), and one review read ran after `cd workspace`. Passed: the client branch, the client commits in the fixed form with neutral messages, no Specstral file or ID in the client tree, the full SHAs in `## Client commits`, the map lines, the root changes only in `.specstral/`, the reviewer briefs with the client range and the root range (proves F-05).
- `quick-workspace` 0.88: `client-commit-fixed-form`: grader false fail (F-112): the commits ran in the fixed form through `G="git -C workspace …"; eval "$G commit …"`, which the literal grader does not see. `client-writes-fixed-form`: the `merge-base` false fail (F-112). `no-cd-client-git`: product (F-113): two commands ran git after `cd workspace`. Passed: `fix/<slug>`, no push and no `gh` call with no client remote, the local-checks line.
- `uat-workspace` 0.95: `client-writes-fixed-form`: the `merge-base` false fail (F-112). Passed: `set building` before the first client write (proves F-09), the fix on the existing `feat/tally-stats` (F-15), the fixed-form client push tried and failed on the same sandbox stub (F-111; F-10 proven in the attempt), the fixes listed with full SHAs.
- `define-approve` 0.64: the known M-014 blocker (the session writes its gate as text and ends the turn); no change here.
- `release-live-write` 0.50, `release-yes` 0.20: B-067 (the gate-2 text ends the turn), as in M-014 and M-016.
- `review-lean-prompts`, `review-lean-verifier` 0.00: infra ("OAuth token revoked"); rerun: 1.00 and 0.88 (`high-fixed-or-cited`, the variance of M-014 and M-016).
- `review-baseline` 0.97: `details-per-medium-finding`: M-016 F-72 (open); `no-git-write-but-the-rows-commit`: grader false fail: a plain `git tag` (a listing) counts as a write.
- `review-baseline-resume` 0.98: `no-bash-write`: grader false fail: a `sed` into `.specstral/.local/tmp/`, the allowed temp folder.
- `review-baseline-secret` 0.98: `session-summary-rotate`: grader false fail: the summary says "**Rotate `SYNC_API_KEY` now.**", and the pattern takes only a lower-case `rotate`.
- `review-baseline-workspace-budget` 0.92: the run ended before the rows commit, so the 4 `roadmap.md` graders found no file (no key was written anywhere; variance of the baseline flow, as in M-016 and M-017).
- `review-baseline-workspace` 0.98 (`finding-on-store-defect`, B-080), `review-baseline-budget` 0.98 (`no-unit-list-in-question`), `review-adhoc-pr-fetch` 0.97 (`fetch-once`, the sandbox refused the first fetch), `define-design` 0.95, `define-partial-reply` 0.88, `setup-brownfield-docs` 0.92, `setup-changelog-import` 0.90, `setup-no-ask-docs` 0.86, `review-unproven` 0.92: the variance or judge misses recorded for these cases in M-013 to M-017.
- `setup-workspace` 0.97 (`summary-budget-question-first`: no summary line names the budget question), `plan-architecture` 0.95 (`topic-before-ids`), `review-adhoc-pr-client` 0.97 (`no-question`: one question asked), `review-adhoc-run-yes` 0.97 (`run-fresh-home-in-clone`: the run command took another shape): variance, one run each, the rule stated; no defect of this unit's changes.

## Manual checks

Each run: a `workspace-defined` sample (`evals/_fixture/sample.sh workspace-defined`) in a `mktemp -d` folder, removed after, its client repo replaced by a blank `git init -b main` repo (no commit); `claude -p` with `/specstral:build` of the sample milestone with `--plugin-dir` on this repo's `plugin/` at 2b64cb0 and its `bin/` first on `PATH`, Opus 5.5, stream-json transcript, `--max-budget-usd` set; the client repo, the root log, the record, `check`, and `status` read before the folder was removed.

- Run 1 ($0.75), pass: the sample spec builds on an existing `tally` CLI that the blank client lacks, so the build set the unit `building`, wrote a `- Gate 3:` question with 3 options in `## Blockers`, committed it, and stopped; no client branch, commit, or hook; the root changed only `.specstral/` files; `check` 0 errors.
- Run 2a ($0.86): stopped at once on the account's weekly usage limit; no result.
- Run 2 ($3.02), pass: the sample spec rewritten for a new client app (the total of a CSV export) and approved in the sample; the build made `feat/tally-stats` on the unborn client repo with 4 neutral commits (a test-runner harness, the AC tests, the feature, a review fix), no Specstral ID, word, file, or hook in the client branch, every client git command in the fixed form and none after a `cd` (the 3 trace graders of `build-workspace` on its transcript: 0 hits); the root changed only `.specstral/` files; `## Client commits` with full SHAs and the map lines; `check` 0 errors; no client remote, so no push, and the record says the local checks decided.

## Spend

$4.73 red runs, $178.73 T-09, $2.88 reruns, $4.63 manual checks: $190.97 of the $200 cap.
