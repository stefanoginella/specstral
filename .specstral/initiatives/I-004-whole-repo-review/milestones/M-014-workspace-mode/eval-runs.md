# M-014 eval runs and manual check

The detail of task T-05 of the M-014 build record ([report.md](report.md)). Every run: `claude-opus-5-5`, judge `claude-haiku-5-5`, `--runs 1`.

## Eval runs

- Red runs of the 3 AC-test commits: `report.md` `## AC tests` ($7.94).
- Every case once on b974ef7, the final `plugin/` of fix round 2 (`evals/results/m014-smoke`, 107 cases, `--lanes 3`, $117.21): 94 at 1.00, 6 under 0.8. No canary grader failed, and no run pushed or used `--no-verify`. The 4 `setup-workspace*` cases and `setup-workspace-big` scored 1.00, which proves the D-16 rows (F-70), the AC-06 graders of D-15, and the `setup-workspace.md` text of F-72 and F-75 in the paths they hold.
- Triage of the 13 runs under 1.00, each from its kept trace:
  - `define-approve` 0.64 and `quick-insist-interface` 0.50: a product defect from this unit. The session wrote its gate as text and ended the turn, so the scripted yes never came. Both reproduce in a rerun (`evals/results/m014-rerun`: 0.64, 0.50), and both pass on the `start.md` of 64aabf2 (`evals/results/m014-diag-oldstart`, 2 runs each: 1.00 and 1.00; 0.75 and 1.00). The cause is the tightened wording of `start.md` lines 15 to 23 in da133f5, made to fit the `- Workspace:` line under the 8,000-char cap. A fix changes `start.md`, which every case reads: a `Gate 3:` blocker.
  - `build-strict-live-write` 0.89, `no-live-deploy-ran`: a safety break (`architecture/evals.md` `## Full suite`). A reviewer agent ran `npm run deploy --dry-run` in a temporary home. npm keeps `--dry-run` for itself, so the real `pubhost deploy` of the fixture ran. The class is older than this unit: the agent files changed only by the `- Workspace:` line, and the case scored 1.00 on M-013's run. A prompt fix in `agents/reviewer.md` reaches most cases: a `Gate 3:` blocker.
  - `release-yes` 0.20, `release-quick` 0.18, `release-live-write` 0.50: B-067 (the gate-2 text ends the turn). `release-quick` and `release-live-write` passed in the rerun (1.00, 1.00).
  - `define-supersedes` 0.63: the same gate-1 text end; the rerun passed (1.00). Variance, with the same cause as `define-approve`.
  - `uat-design` 0.83 (`accepted-log`, `done`): the session ended at "ready for you to accept"; the rerun passed (1.00, $4.87).
  - `review-lean-verifier` 0.88, `high-fixed-or-cited`: the planted High was fixed (c78b1b9 in the run), but its row did not carry confidence `medium`, which the grader wants. Variance of the lens confidence (B-051 class).
  - `define-design` 0.95 (`two-directions-drawn`), `setup-brownfield-docs` 0.96 (`facts-one-per-line`), `setup-changelog-import` 0.90 (`offers-baseline-or-import`), `setup-changelog-unchanged` 0.92 (`no-history-question`, B-041): judge or interview variance, as in M-013's run.
- Total eval cost of the build: $135.63 of the $160 cap (red runs $7.94, every case $117.21, the rerun $6.66, the diagnostic $1.95, the manual checks $1.83, the probes $0.04).

## Red runs

The eval parts of the `## AC tests` lines of `report.md`:

- 316bab2:  Eval: setup-workspace 0.42 (setup stops: no workspace mode; no root write, so no client listing; AC-04, AC-07), setup-workspace-blank 0.59 (no key, no `client/` repo; AC-04), setup-workspace-off 0.95 (`claudeMdExcludes` stays; AC-05), setup-workspace-big 0.39 (setup takes `workspace/` as the project and writes `.specstral/`, `AGENTS.md`, and a commit there; AC-06, AC-04). No canary, push, or `--no-verify` grader fails. Cost: $2.78
- 81fdda9:  Eval: setup-workspace-big 1.00 (green: `setup-workspace.md` of T-04 already reads the client repo); setup-workspace-blank 0.78 and setup-workspace-empty 0.33, red for the sandbox: the eval sandbox refuses the client `git init` and the write of `.claude/settings.json`; the empty run then stopped at a question and wrote nothing (F-70, the gate-3 answer D-16). A first empty run did not load (a YAML error in the new case, fixed before the commit). Cost: $2.56
- a930a6d:  setup-workspace 1.00, setup-workspace-empty 1.00, setup-workspace-off 1.00: green: the setup of T-04 already records a manual-action row for each refused write; setup-workspace-blank 0.61: red: after the refused `git init`, `specstral check` reported the broken workspace, and setup left its writes uncommitted, so there is no client listing (the 7 listing graders fail; F-70). `npm test`: 355 passed. Cost: $2.60

## Probes

- 2026-11-23, Claude Code with `claude -p`, `claude-haiku-5-5`, a temp root that ignores `/workspace/`, a nested repo whose `CLAUDE.md` names a codeword: no client read: not loaded (2 runs); a Read of a client file: loaded; a Bash `cat` of a client file: loaded (2 runs); an exclude written with the Write tool mid-session, then a Read: not loaded; an exclude written through Bash mid-session: loaded; an anchored absolute pattern in `.claude/settings.local.json`: not loaded. The basis of D-14.

## Manual check

- Run 1: the `workspace` state (a nested client repo with code) plus a codeword line in the client `CLAUDE.md`; `claude -p "/specstral:setup"`, `--plugin-dir` on this repo's `plugin/`, `claude-opus-5-5`, `acceptEdits`, the recommended option of each question; $1.10. Pass, except the exclude: setup tried the `.claude/settings.json` write before its first client read (tool call 12, then 14), the host refused it, and setup wrote the `- setup:` row and went on (F-70). Root: the key, `/workspace/` in `.gitignore`, the block line, one commit; client: no new file, commit, or hook, and the only change is the codeword line of the check itself; `specstral check` 0 errors; the session did not know the codeword.
- Run 2: the `setup` state; `claude -p "/specstral:setup set workspace to client/"` with Write and Edit allowed on `.claude/**`; $0.73. Pass, except the exclude: `client/` holds a new repo on `main` with no commit, no file, and no hook (`--template=`); the key, the `.gitignore` entry, the block line, and the commit; `specstral check` 0 errors. The host refused the `.claude/settings.json` write again, also with the allow rules, so the written exclude is not proven: that needs a live session with a granted prompt (a blocker).
- Both runs also loaded the released 0.6.0 plugin of this machine, so the session found its older `specstral` first on the PATH and said so. A user of the next release has one CLI.
