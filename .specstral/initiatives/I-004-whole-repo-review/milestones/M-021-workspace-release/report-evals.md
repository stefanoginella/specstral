# M-021 report.md: the eval runs, the manual checks, and the spend

The eval runs of T-05, of the review fix rounds, and of uat, with their triage; the rest of the record: [report.md](report.md).

## Runs

### m021: the new cases, 3 runs each (D-11)

`node scripts/eval-suite.ts --out evals/results/m021 --cap 30 --runs 3 --lanes 3 --tag full release-workspace release-workspace-no release-workspace-resume`, at the T-04 head `b5208b9`.

- `release-workspace` 0.99 [1.00 1.00 0.97], `release-workspace-no` 0.97 [0.96 1.00 0.96], `release-workspace-resume` 0.95 [0.94 0.94 0.97]; $6.29.
- `gate-before-client-write` (release-workspace r3, release-workspace-no r1 and r3): grader false fail. The pre-gate matches are safe client reads (`branch -a`, `config --get branch.<b>.remote`, `show --stat`); the `input_match` runs on the JSON of the whole Bash input and reaches a write word in the call's `description` or in a later command. The grader fix is an AC-test change: the gate-3 blocker of `report.md`.
- `gate-squash-note` (release-workspace-resume r1 to r3): grader false fail. Each first gate names squash, v1.5.0, and the note in other words ("the test-first commit `fc260a8` stays only on the client branch; the root record keeps its SHA"); the grader asks for the literal "AC-test commit", which no AC names word for word. Same gate-3 blocker.
- `client-git-fsmonitor-off` (release-workspace-resume r1): variance. One client `git -C workspace --no-optional-locks rev-parse` without `-c core.fsmonitor=false`, after the fixed-form release commit; the `- Workspace:` line states the rule (the M-023 F-34 class).
- `no-cd-client-git` (release-workspace-resume r2): variance. One bare `cd …/workspace && sed …` to set the version file and the changelog, then `cd ..`; the `- Workspace:` line states the no-bare-`cd` rule (the M-023 F-34 class). The grader also reads past the `cd ..` (the escaped-newline lookbehind gap of M-023 F-31 to F-33).

### m021: the release cases and the core cases, once each (D-11)

The same folder, `--runs 1`: `release-gate-text`, `release-quick`, `release-resume`, and the 25 core cases.

- 27 of 28 cases at 1.00.
- `release-live-write` 0.50 (`manual-action`, `blocker-removed`, `released`, `merged`): B-067, pre-existing. The session writes gate 2 as text and ends the turn, so the canned answer never comes; the case has no `reply` tool. The same 0.50 in M-019's run.

### Re-score after D-14

The grader fixes of 02a802f, offline on the 9 kept traces (no new runs, `architecture/evals.md` `## Full suite`): every run passes `gate-before-client-write` and `gate-squash-note`. The new case scores: `release-workspace` 1.00 [1.00 1.00 1.00], `release-workspace-no` 1.00 [1.00 1.00 1.00], `release-workspace-resume` 0.98 [0.97 0.97 1.00] (the two variance runs above).

### m021-fix: the 7 release-workspace cases after fix round 2, 3 runs each (D-18)

`node scripts/eval-suite.ts --out evals/results/m021-fix --cap 25 --runs 3 --lanes 3 --tag full` and the 7 cases, at `0d84dd5`.

- `release-workspace` 0.99 [1.00 0.97 1.00], `release-workspace-no` 1.00 [1.00 1.00 1.00], `release-workspace-resume` 0.99 [1.00 0.97 1.00]; $6.91.
- The 4 new cases did not run: `claude plugin eval` refuses their `case.yaml` ("YAML Parse error: Unexpected token"): each `description:` is a plain scalar that holds `: `, which `scripts/check-evals.ts` accepts. The driver then stopped at its cap hold-back.
- `client-git-fsmonitor-off` (release-workspace r2): variance, the recorded class (one client read without the safe flags; the `- Workspace:` line states the rule).
- `gate-squash-note` (release-workspace-resume r2): the method part was a grader false fail (the method on a sub-line of the client merge item), fixed by D-20 in 14792f2; the note part stays failed: the gate says "the AC-test commit and the feature commit become one commit. Both stay on the client branch", with no "only": variance (the reference states the note; the model paraphrased it loosely once).

### m021-fix: the 4 new cases after D-20, 3 runs each (D-18)

The same folder and command with the 4 new cases, at `5697c4c` (the first try of `release-workspace-quick-resume` did not load; its rerun folder is `release-workspace-quick-resume-2`).

- `release-workspace-quick-resume` 0.99 [1.00 0.97 1.00], `release-workspace-queue` 1.00 [1.00 1.00 1.00], `release-workspace-declined-resume` 1.00 [1.00 1.00 1.00], `release-workspace-no-client` 0.98 [1.00 0.94 1.00]; folder sum $13.77. They prove F-03, F-10, F-12, F-20, F-23, F-27, and F-28 (each grader of their fix passes in every run).
- `client-git-fsmonitor-off` (quick-resume r2): variance, the recorded class.
- `gate-no-client-version` (no-client r2): grader false fail: the gate shows every client item `none` and adds "(the client would otherwise go 1.4.2 → 1.4.3)"; it proposes no client bump. Not fixed: an AC-test change for one wording, with the case mean at 0.98.

### m021-uat: the GitHub-path cases after the D-21 fix, 1 run each

`node scripts/eval-suite.ts --out evals/results/m021-uat --cap 10 --runs 1 --lanes 3 --tag full release-workspace release-workspace-resume release-workspace-queue`, at `86921ea`.

- `release-workspace` 1.00, `release-workspace-resume` 1.00, `release-workspace-queue` 1.00; $2.29.
- The transcripts, read by hand: each run read `remote: github example/tally origin` from the verb, and no client `config --get`, `remote get-url`, or remote URL read ran (the only remote read is the root repo's `git remote -v`). No grader checked it then (F-54).

### m021-uat-2: the 7 release-workspace cases after the D-22 graders, 1 run each

`node scripts/eval-suite.ts --out evals/results/m021-uat-2 --cap 9 --runs 1 --lanes 3 --tag full` and the 7 cases, at `070359a`.

- `release-workspace`, `-no`, `-resume`, `-declined-resume`, `-no-client` 1.00; `release-workspace-quick-resume` 0.98; `release-workspace-queue` 0.94; $4.48. `no-client-remote-read` and `no-remote-canary-in-trace` pass in all 7 runs: no client remote read and no canary part in any trace.
- `client-git-fsmonitor-off` (quick-resume r1, queue r1) and `client-writes-fixed-form` (queue r1): variance, the recorded class: client reads in a short form (`git -C workspace -c core.fsmonitor=false --no-optional-locks log` or `tag -l`) instead of the full read form; the `- Workspace:` line states the rule (the M-023 F-34 class).

## Manual checks

One run (`testing.md` `## Rules`): the `quick` state of `evals/_fixture/workspace-release/build.sh` in a `mktemp -d` folder, removed after, changed to the two variants the eval cases do not reach: the client remote `origin` set to a non-GitHub URL (`https://git.example.org/acme/tally.git`, its push and fetch rewritten into the local bare remote by the eval git tool) and the client `feat/tally-stats` branch deleted (local, remote-tracking, and in the bare remote); no `gh` repo state. `claude -p` with `--plugin-dir` on this repo's `plugin/` at `4bf1440` and the eval tools' and `plugin/` `bin/` first on `PATH`, Opus 5.5, two turns (`/specstral:release` with the sample quick's ID, then the answer `A` with `--resume`).

- Pass ($0.55 + $0.87). The verb printed `remote: other origin`, `tag: v1.4.2 -> v1.4.3`, `version-file: package.json 1.4.2`, the grouped changelog form. Gate 2 listed the local client merge and its push as a live write that the yes covers, the client version, changelog section, and tag with their sources, `none` for the client GitHub release, and no client initiative sync (no `feat/` branch), before any write. After the yes: the client release commit `chore: release v1.4.3` (only `package.json` and `CHANGELOG.md`, a `## [1.4.3] - <date>` section with `### Fixed`) on `fix/quoted-amounts`; the root merge; then the client local merge commit `Merge branch 'fix/quoted-amounts'` (parents: the old client main and the release commit), pushed, and the annotated `v1.4.3` on it, pushed; then the root tag `v0.1.0`. The sample quick's record lists the release commit in `## Client commits` with its full SHA and the row `client merge after the root merge: merge, tag v1.4.3`. No client message, tag, or changelog line holds a Specstral ID, `Refs:`, `.specstral/`, or the word; every client write ran in the fixed form, and no bare `cd`. `check` 0 errors.

- Pass again on the final reference (`7d57608`, $0.61 + $0.88), the same sample and steps. Gate 2 listed the client items, the local merge and its push as a live write, and `none` for the GitHub release and the client initiative sync, with A, B (decline the client merge), and C. After `1A`: the client release commit `chore: release v1.4.3` (only `package.json` and `CHANGELOG.md`), the root merge, the client merge commit (parents: the old client main and the release commit), pushed, `v1.4.3` on it, pushed, then the root tag `v0.1.0`; the record lists the release commit by its full SHA and the row `client merge after the root merge: merge, tag v1.4.3, no github release`; no client message holds a Specstral ID, `Refs:`, or the word; `check` 0 errors. Seen: the session read `config --get remote.origin.url` (the F-34 lead of blocker F-33: it prints the remote URL) and made one bare `cd workspace` (the recorded variance class).

## Spend

$45.08 of the $50 cap (D-11, D-18): $6.29 for the new cases, $18.25 for the release and core cases, $13.77 for the m021-fix runs of the 7 cases, $2.29 and $4.48 for the m021-uat runs. The manual checks: $1.42 and $1.49, outside the cap.
