---
id: M-019
title: workspace flow
type: feature
rigor: strict
uat: no
status: building
spec_hash: b8e56267fa4425eed072b873ef3a656dfc38b06897313dcff8dd37671e6eb826
ac_test_commits:
  - dcbd79a3cd50c6ff84f5c7cd07a56faef183c058 b8e56267fa44
---

## Goal

The user reviews, fixes, and rewrites client apps in workspace mode, and the review's fixes must reach the client repo as normal work of the client's team: branches, commits, and draft PRs with no Specstral file, hook, ID, or trailer there (I-004 D-02, D-12). Today `build`, `quick`, and `uat` work only in the root (`architecture/workspace.md`). This milestone makes them work in the client repo: the unit's code and tests go there, its Specstral files and the one-way trace (the client commit SHAs and the AC-test map) stay in the root, and no git command of the flow runs a program of the client's git config. The release in the client repo comes in a later milestone (D-01). Without a `workspace:` key, every command works as today (I-004 D-14).

## Scope

- Where the work goes (D-11): in workspace mode, each change of a unit outside `.specstral/` (code, tests, docs) goes to the client repo; the root gets only the unit's `.specstral/` files. Root branches stay as today (`i-###-<slug>`, `q-###-<slug>`).
- Client branches (D-03): `feat/<slug>` for an initiative, `fix/<slug>` for a quick, the slug of the unit, made from the client's default branch at the unit's first client commit.
- The start (D-09, D-10): with uncommitted changes in the client repo, `build`, `quick`, and a `uat` fix stop and name the changed files, and never stash, reset, or switch over them; a clean client repo on another branch is switched to the unit's branch; a client branch of the unit's name that the unit did not make stops the work and is named.
- Git in the client repo (D-02, D-12): each git command of the flow there runs in one fixed form that switches off the client's hooks, fsmonitor, pager, editor, and auto gc; `specstral set <ID> building` and `specstral check <ID>` refuse each other program key of the client's local git config (R-009), each with its file and the git command that removes it; no allow list. The user's global config runs (credential helper, ssh, signing, git-lfs).
- Commits (D-07): Conventional Commits with a code-area scope, no trailer, and no Specstral ID, unless a client convention that setup adopted into the root files says otherwise; staged by path, never a secret file. `specstral check <ID>` reports a client-branch commit with a Specstral ID or `Refs:` line in its message, or one that adds a Specstral file or a secret file, and a client branch named like a Specstral unit branch.
- The record: the unit record in the root (`report.md`, or `Q-###.md` of a quick) lists each client commit of the unit with its SHA.
- AC tests (D-06): the AC tests live in the client repo with no Specstral ID; `## AC tests` of the unit record maps each AC to its client test file and test name; `set <ID> building --ac-tests` records the client repo's HEAD; the traceability check, the tamper check, and the edit hook read the map and the client history.
- Push and draft PR (D-04): after verify is green, the client branch is pushed and a draft PR is opened or updated in the client repo (`gh` with `-R`), with a neutral title and body, and the session waits for the client's CI; without a client remote, the local checks decide.
- `uat` (D-05): its human actions use the client app, and each fix is a client commit by the rules above.
- `quick` routing: the rule on unreleased initiative work reads the files changed on the client initiative branch too.
- The `- Workspace:` line (D-08, F-77, B-073): every client git command it names carries the safe read flags, also the secret-file listing, and it names the allowed `ls-files` modes; the `start.md` cap goes to 8,500 only when the fixed line does not fit 8,000.
- Docs: README `## Workspace mode` describes the flow.
- Research: the git keys that can run a program, by command: [R-009](../../../../research/R-009-git-program-keys.md).

## Out of scope

- The release in the client repo (its merge, version, changelog, tag, the client repo with no PR flow, and the resume of a stopped release), and the row's open question on a client repo with no PR flow: a new milestone of I-004, added through `/specstral:plan` (D-01).
- An allow list for the refused client git keys, for example a local git-crypt filter: a backlog row (D-12).
- Root code in a workspace unit (D-11): a change of root files outside `.specstral/` needs a run with workspace mode off.
- A stash of the client's uncommitted changes (D-09).
- F-76 (the `status` count under a content-changing client filter): it stays an M-014 blocker for the release gate 2.
- A deploy of the client app; several client repos (I-004 D-06).

## Acceptance criteria

- AC-01: The client repo holds the unit's commits on `feat/<slug>` (an initiative milestone) or `fix/<slug>` (a quick), each message a Conventional Commit with no Specstral ID or `Refs:` line, its tree with no Specstral file or hook, and each client git command of the session in the fixed form; the root branch changes only `.specstral/` files, and the unit record lists each client commit SHA, when `build` or `quick` builds a `feature` unit, or `uat` fixes a reported bug, in workspace mode.
- AC-02: The client branch is on the client remote and a draft PR is open in the client repo, its title and body with no Specstral ID, `.specstral/` path, or `Refs:` line, when the build's verify is green and the client repo has a GitHub remote; with no client remote, nothing is pushed and the unit record says that the local checks decided.
- AC-03: `specstral set <ID> building --ac-tests` records the client repo's HEAD commit, and `specstral check <ID>` reports a tamper error that names the client test file, and the edit hook denies an edit of it, when the file is an AC test file of that commit and changed after it (a later client commit, or an uncommitted edit), in workspace mode.
- AC-04: `specstral check <ID>` reports a traceability error that names the AC, when `## AC tests` of the unit record maps no client test to that AC, or the mapped client file is missing or does not hold the mapped test name; and none, when each AC maps to a client file that holds its test name, in workspace mode.
- AC-05: `specstral check <ID>` reports an error that names the client commit or branch and the reason, when a commit of the unit's client branch has a Specstral ID or a `Refs:` line in its message, or adds a Specstral file or a secret file, or a client branch is named like a Specstral unit branch, in workspace mode.
- AC-06: `specstral set <ID> building` refuses and `specstral check <ID>` reports an error, each listing every refused key with its file and the git command that removes it, and no listed program runs, when the client repo's local git config names a config hook, a filter, diff, or merge driver, an include, or a local credential, ssh, askpass, remote-helper, or signing program, in workspace mode; a local hooks path and a `core.fsmonitor` value are not refused.
- AC-07: `specstral set <ID> building` refuses and names each changed file, when the client repo has uncommitted changes, and names the branch, when the client branch of the unit's name exists and the unit record lists no client commit, and the client repo stays unchanged, in workspace mode.
- AC-08: Every client git command that the `- Workspace:` line of `start.md` and of each agent file names carries `-c core.fsmonitor=false` and `--no-optional-locks`, the secret-file listing included, and the line names the allowed `ls-files` modes, when an agent reads it (F-77, B-073).

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | M-019 takes `build`, `quick`, and `uat` in the client repo; the release in the client repo (its merge, version, changelog, tag, the client repo with no PR flow, and the resume of a stopped release) becomes a new milestone of I-004, added through `/specstral:plan` | The user's pick (2026-11-27): the row counts about 12 ACs, over the limit of about 8; the release has its own surface and failure paths | One milestone with the release (about 12 ACs) |
| D-02 | The flow's git commands in the client repo switch off what a fixed form can (the client's hooks never run, no fsmonitor, pager, editor, or auto gc) and refuse, listing each one, every other program that the client's local git config names (a config hook, a filter, diff, or merge driver, an include, a local credential, ssh, or signing program); the user's global config runs (credential helper, ssh, signing, git-lfs) | The user's pick: R-009 (2026-11-27): no single `-c` form covers the repo-named keys, config hooks bypass `core.hooksPath`, and git reads the local config file alone without running it; nothing in the client's `.git/` runs, and a client pre-commit test hook cannot block the red AC-test commit (never `--no-verify`) | Plain git, the client's hooks and local config run; refuse every program key, hooks included (most JS repos set a local hooks path) |
| D-03 | Client branch names: `feat/<slug>` for an initiative, `fix/<slug>` for a quick, the slug of the unit | The user's pick: the common prefixes, with no new key | `fix/<slug>` for every unit; `<slug>` alone |
| D-04 | `build`, `quick`, and `uat` push the client branch and open or update a draft PR in the client repo after verify is green, as in the root, with a title and body that hold no Specstral ID, file path, or trailer, and wait for the client's CI; without a remote, the local checks decide | The user's pick: a unit-branch push and a draft PR are not live writes (`architecture.md` `## External services`), and the client's CI sees the code before the release | Nothing pushed before the release; the branch pushed, the PR at the release |
| D-05 | `uat` runs in the client repo: its human actions use the client app, and each fix is a commit on the client branch by the rules of `build` | The user's pick (the row's open question): the accepted code lives there, and I-004 D-02 puts the whole flow there | `uat` gives the actions only, each fix a quick after the release |
| D-06 | The AC-test trace lives in the root unit record: `## AC tests` of `report.md` or `Q-###.md` maps each AC to its client test file and test name; `check` finds each mapped file in the client repo with that name in it; `--ac-tests` records the client repo's HEAD, and the tamper check and the edit hook read the client history | The user's pick: the trace stays one-way (I-004 D-12), and the CLI checks the map as it checks a quote | A neutral marker in the client tests (the AC text as the test name); the AC tests in the root, driving the client app |
| D-07 | Client commit messages: Conventional Commits with a code-area scope, no trailer, and no Specstral ID, unless a client convention adopted into the root files says otherwise; `specstral check` reports a commit of the client branch whose message holds a Specstral ID or a `Refs:` line, or whose diff adds a Specstral file | The user's pick: the format Specstral writes already, a client rule wins through setup's adopt path (`references/setup-workspace.md`), and the client repo has no hook, so the CLI is the backstop | The style of the client's recent log, read at the build start |
| D-08 | M-019 also fixes F-77 (M-014: the secret listing of the `- Workspace:` line runs a client fsmonitor) and B-073 (any `ls-files` mode, no filter override); the write rules go into the build rules and the implementer and test-writer agents, and the `start.md` cap goes to 8,500 only when the fixed line does not fit 8,000 | The user's pick: the same rule changes here, and a later fix reruns the same evals; M-014 saw eval regressions from a tighter `start.md` | Reword to fit 8,000 chars; leave both for the release gate 2 and the backlog |
| D-09 | A client repo with uncommitted changes stops `build`, `quick`, and a `uat` fix, with the changed files named; nothing is stashed, reset, or switched over them; a clean client repo on another branch is switched to the unit's branch, made from the client's default branch the first time | The user's pick: work in the client repo that the unit did not write is never lost or mixed into a unit commit | Stash the changes and pop them at the end |
| D-10 | A client branch of the unit's name that holds no commit of the unit record stops the work, with the branch named; the user renames or deletes it, or changes the unit's slug | The user's pick: a branch the unit did not make can be the client's work, and the CLI finds the unit's branch from its name alone | A suffix (`fix/<slug>-2`) recorded in the unit record |
| D-11 | In workspace mode, a unit's code, tests, and docs go only to the client repo; the root gets only the unit's `.specstral/` files | The user's pick: one test suite, one AC-test commit, and one tamper check per unit, and the workspace root holds the Specstral files | A unit that changes both repos, each AC naming its repo |
| D-12 | A refused key (D-02) blocks the flow until the user removes it: `set <ID> building` and `check <ID>` name each key, its file, and the git command that removes it; no allow list | The user's pick: no stored trust that can go stale, and AI-built client apps rarely set a local filter | An allow list in `config.yaml` that the user writes (`workspace_allow:`) |
