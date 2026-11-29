---
id: M-023
title: workspace flow fixes
type: feature
rigor: strict
uat: no
status: building
spec_hash: 4ca7f3327585011870e966dd80cd6f5fafb986070c1b8845863e550b099700bc
ac_test_commits:
  - 3f55176370663a08192c9026442ab9e935b2cff8 4ca7f3327585
---

## Goal

The user fixes client apps in workspace mode, and M-019 shipped the flow with 9 open blockers: two client git settings and two name checks still let a hostile client repo write a user file or reach a shell command, a root-only unit lost its tamper check, sessions still read client refs outside the safe form, and the evals never proved the client push and draft PR. This milestone is fix round 3 of M-019 as its own unit (I-004 D-18), so that the client release (M-021) builds on a workspace flow with no known hole and with eval proof of its push and draft PR.

## Scope

- CLI, the client config refusals of `specstral set <ID> building` and `specstral check <ID>` (`architecture/workspace-flow.md` `## Git in the client repo`):
  - F-110: the local keys `http.cookieFile`, `http.<url>.cookieFile`, `http.saveCookies`, and `http.<url>.saveCookies` are refused, each with its file and its `--unset-all` fix. No other local key writes a host file or sends a user file's content: `core.worktree` and `core.bare` (a work tree outside the folder) are already the broken-workspace problem "not a git repo of its own" (tested with the 0.7.0 bundle, 2026-11-29), and `trace2.*` is not read from a local config (researcher, git 2.56.1 tests and `Documentation/config/http.adoc`, 2026-11-29).
  - F-24: a legacy remote file (`.git/remotes/<name>` or `.git/branches/<name>`) is refused, whatever it names (D-02).
  - F-27: a remote URL of the config (`url` or `pushurl`) whose `<owner>/<repo>` part holds a character other than a letter, a digit, `.`, `_`, or `-` is refused, and the whole target of `refs/remotes/origin/HEAD` (its remote part too) is checked by the name rule of M-019 D-27.
- CLI, the D-28 skip (`architecture/workspace-flow.md` `## AC tests`), F-108: with workspace mode off, `check` skips the client tamper check and traceability of a unit only when its record has a map line in `## AC tests` or a line in `## Client commits`; a root-only unit with a gone AC-test commit gets its tamper and traceability errors again.
- Prompts, F-13 and F-113 (with F-51): the `- Workspace:` line of `references/start.md` and of each agent file names the client ref reads `rev-parse`, `symbolic-ref` with one ref (its read form), and `merge-base` in the safe read form, and says that every client git command runs with `-C '<path>'`, never after a `cd` into the client folder (D-01).
- Eval AC-test fixes:
  - F-111 and F-41: the eval git tool runs the rewritten client push to the local bare repo with the real git's `receive-pack`, so `build-workspace` proves the M-019.AC-02 push and draft PR, and the `--base` of the PR.
  - F-112: the client write graders of `build-workspace`, `quick-workspace`, and `uat-workspace` stop at a command boundary (a `merge-base` read is no `merge`), skip heredoc text, and read a fixed-form write through `G="git -C …"; eval "$G …"`.
- Evals (D-03): `build-workspace`, `quick-workspace`, and `uat-workspace` 3 runs each, and the other workspace cases and the core cases once each, cost cap $55.
- The red reproductions in `.specstral/.local/tmp/m019-blockers/` (F-110: `workspace-cookie-file.repro.test.ts`, red at 2e277be; F-108: `gone-ac-commit.tail.ts` from line 77, its lines 1 to 76 are `test/check.test.ts` lines 1 to 76) seed the AC tests; the folder is deleted once the AC tests exist.
- At close: each of the 9 lines leaves the M-019 `## Blockers`, and its `## Findings` row result (in M-019 `report.md` and `report-findings.md`) becomes `fixed in <commit>` (`references/review.md`).

## Out of scope

- B-083: an allow list of refused client git keys.
- B-084 to B-087: the review of a workspace unit's client range, the nested `node --test` checks, the root `log` reads without `-c log.showSignature=false`, and the two false-failing graders of the baseline cases.
- The release in the client repo: M-021 workspace-release.
- A client `.git` file that puts the client git dir outside the folder: B-091 (D-04).
- One fresh worktree per variant for the agents that patch, test, and revert: B-092 (the user's note, 2026-11-29).

## Acceptance criteria

- AC-01: `specstral set <ID> building` refuses and `specstral check <ID>` reports an error, each naming the key, its file, and its `--unset-all` command, when the client repo's local git config sets `http.cookieFile`, `http.<url>.cookieFile`, `http.saveCookies`, or `http.<url>.saveCookies`, in workspace mode.
- AC-02: `specstral set <ID> building` refuses and `specstral check <ID>` reports an error that names the file and how to move the remote into the config, with no URL of the file in the output, when the client repo has a legacy remote file (`.git/remotes/<name>` or `.git/branches/<name>`), in workspace mode.
- AC-03: `specstral set <ID> building` refuses and `specstral check <ID>` reports an error that names the remote or the ref and its fix, with no URL in the output, when a client remote URL or push URL has an `<owner>/<repo>` part with a character other than a letter, a digit, `.`, `_`, or `-`, or when any part of the target of the client's `refs/remotes/origin/HEAD` has a character other than a letter, a digit, `.`, `_`, `/`, or `-`, in workspace mode.
- AC-04: `specstral check` reports the tamper error of a recorded AC-test commit that the root repo does not hold, and the traceability error of each AC that no root test names, when there is no `workspace:` key and the unit's record has no map line in `## AC tests` and no line in `## Client commits`; with such a line, it gives only the one skip warning of the unit.
- AC-05: The `- Workspace:` line of `start.md` and of each agent file names `rev-parse`, `symbolic-ref` with one ref, and `merge-base` as client reads in the safe read form, and says that every client git command runs with `-C '<path>'` and none after a `cd` into the client folder; and every client git command of a `build-workspace`, `quick-workspace`, or `uat-workspace` run is a safe-form read or a fixed-form write, with no git command after a `cd` into the client folder, when the session reads the client default branch, HEAD, or merge base.
- AC-06: The client branch is on the client remote, and one draft PR is open for it with the bare default branch name (`main`) as its base, when `build-workspace` runs and the build's verify is green.
- AC-07: The client write graders of `build-workspace`, `quick-workspace`, and `uat-workspace` pass a transcript whose client writes all run in the fixed form, also with a `merge-base` read, a plain `git -C workspace push` inside heredoc text, and a fixed-form write through `G="git -C …"; eval "$G …"`, and fail a transcript with one client write outside the fixed form, when they grade sample transcripts.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | F-13 and F-113: the `- Workspace:` line allows `rev-parse`, `symbolic-ref` with one ref, and `merge-base` in the safe read form, and says that every client git command runs with `-C '<path>'`, never after a `cd` into the client folder | The user's pick (2026-11-29): the T-09 traces show the sessions reach for these reads, the review needs the merge base, and `start.md` (8,186 chars) stays under its 8,500 cap | `status` prints the client default branch and HEAD (a change of the `status` contract, and the merge base and each new HEAD still need a read); both |
| D-02 | F-24: a legacy remote file (`.git/remotes/<name>`, `.git/branches/<name>`) is refused whatever it names; the fix moves the remote into the config | The user's pick (2026-11-29): git documents both folders as legacy, and one rule then also covers their URLs for F-27, with no parser of the legacy format | Refused only with a local path or `file://` URL (the plan row) |
| D-03 | Evals: `build-workspace`, `quick-workspace`, and `uat-workspace` 3 runs each (about $13), the other 9 workspace cases (about $18) and the 25 core cases (about $16) once, cost cap $55; the eval git tool change reaches only these 3 cases, since only their state writes the client push URL | The user's pick (2026-11-29): `testing.md` `## Rules` Smoke suite and the Definition of Done; the estimates are the last recorded runs of `evals/reach-map.json` | The 3 cases and the core cases, cap $35; the 3 cases alone, cap $25 (the plan row), the rest at the release |
| D-04 | A client `.git` file (`gitdir: <elsewhere>`), which puts the client git dir outside the folder and passes the workspace check (tested, 2026-11-29), becomes a backlog row | The user's pick (2026-11-29): it is also the form of a git worktree and an absorbed submodule, the fixed form runs no hook of that git dir, and its config gets the same refusals | Refuse it in this milestone; nothing |

