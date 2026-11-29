---
id: M-023
changelog:
  - "Security: in workspace mode, `specstral set <ID> building` and `specstral check <ID>` refuse a client repo whose local git config sets `http.cookieFile` or `http.saveCookies` (also per URL), each with its `--unset-all` fix."
  - "Security: in workspace mode, a legacy remote file in the client's `.git/remotes/` or `.git/branches/` is refused, with a fix that adds the remote to the config before it removes the file; a symlinked folder there is refused as one item and never followed."
  - "Security: in workspace mode, a client remote URL whose `<owner>/<repo>` part holds shell syntax, and an `origin/HEAD` target with shell syntax in any part (also one that names no commit), are refused."
  - "Fixed: without workspace mode, `specstral check` again reports the tamper and traceability errors of a unit whose record has no client AC-test lines."
  - "Changed: sessions and agents read the client repo's default branch, HEAD, and merge base in the safe read form, run every client git command with `-C`, and never `cd` into the client folder."
---

## Summary

M-023 is fix round 3 of M-019 (I-004 D-18), `strict`. Built: the client config refusals of `set building` and `check` (cookie keys, legacy remote files by D-02, D-05, D-06, the `<owner>/<repo>` part and the whole `origin/HEAD` target), the D-28 skip tied to a map or client commit line (AC-04), the `- Workspace:` line with the ref reads, `config --get`, the `-C` rule, and a bare-`cd` ban (AC-05), the eval git tool's push with the real `receive-pack` (AC-06), and the client write and read graders (AC-07). AC-test commit 3f55176; review: 7 lenses, F-01 to F-34, 2 fix rounds, 2 re-reviews. Evals ($61.19 of the $75 cap, D-07): AC-06 proven in 3 of 3 `build-workspace` runs; the 9 M-019 blockers are closed in M-019's record.

Open blockers: F-31 to F-33 (gaps of the function forms in the eval graders, F-31 a regression of fix round 2) and F-34 (AC-05 not met by the evals: 4 of 9 runs still ran client git after a bare `cd workspace` or without the safe read flags). They wait for the user at release. F-04 (pre-existing credential keys) is backlog row B-093.

## Checklist

- [x] T-01: the contracts: `architecture/workspace-flow.md`, `architecture/workspace.md`, and the `testing.md` risk row of the client git config
- [x] T-02: the client config refusals of AC-01 to AC-03, with the rebuilt bundle
- [x] T-03: the D-28 skip condition of AC-04, with the rebuilt bundle; the m019-blockers folder deleted
- [x] T-04: the `- Workspace:` line of AC-05 in `references/start.md` and each agent file, with its hub-map entry
- [x] T-05: the eval git tool push of AC-06, and the write graders of AC-07
- [x] T-06: the evals of D-03, under the $75 cap of D-07: `m023`, `m023-fix`, `m023-setup` ($61.19), each run under 1.00 triaged in `## Eval runs`
- [x] T-07: M-019's record: the 9 blocker lines leave `## Blockers`, and each `## Findings` row result becomes `fixed in <commit>`
- [x] review (strict: spec/intent, correctness, security, simplicity, test quality, agent instructions, data/API contract; skipped: performance: no per-item or I/O loop; UI/a11y: no UI; documentation quality: no user doc changed; 2 fix rounds, 2 re-reviews; F-31 to F-34 open)
- [x] verify (checker: pass; `npm run check` with `env -u GIT_CONFIG_COUNT GIT_CONFIG_GLOBAL=/dev/null`, 699 tests; DoD bundle commits; `specstral check M-023` clean; AC-test commit 3f55176 red, 13 failing; evals from `## Eval runs`, AC-05 eval part open as F-34; manual check skipped: no command flow beyond the evals changed; push skipped: waits for the user's yes, AGENTS.md)

## AC tests

- 3f55176: npm test → 13 failing: `set building` does not refuse the cookie keys, legacy remote files, or unsafe `<owner>/<repo>` and `origin/HEAD` names (AC-01 to AC-03, 7 tests); `check` gives only the D-28 skip warning for a root-only unit (AC-04, 2); the `- Workspace:` line names no ref reads (AC-05); the rewritten push fails on the `git-receive-pack` stub (AC-06); the write graders match `merge-base` and heredoc text and miss `eval "$G …"` (AC-07, 2)

## Blockers

- F-31: since 8dd3ac8 the commit grader misses a fixed-form commit in a function called with arguments or not first in its body (a false fail on a correct run).
- F-32: the writes grader passes a plain client write through a function whose body starts with another command, or through `function W {`.
- F-33: the read grader has the same function gap (AC-05).
- F-34: AC-05 is not met by the evals: 4 of 9 `m023-fix` runs ran client git after a bare `cd workspace` or without the safe read flags, after the bare-`cd` ban of fix round 1. Options: a hook that refuses a bare `cd` into the client folder (a new product rule), another prompt change and a rerun, or accept the rate as variance.

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | High | high | no | security | src/workspace.ts:406 | injection: the whole-ref rule checks the `origin/HEAD` target only when it resolves to a commit, so a dangling or non-commit target with shell syntax passes `set building` and `check` (AC-03) | fixed in a6aa3d3 (red: 3 failing: set building exits 0 for a dangling and a blob target with shell syntax; check shows no error) |
| F-02 | High | high | no | security | src/workspace.ts:424 | injection: the legacy-remote walk follows a symlinked `.git/remotes` or `.git/branches`, and the printed `rm` fix deletes the user's files outside the client repo | fixed in d699893 (red: 2 failing: the printed rm fix deletes a file in the symlink target; an item prints rm of the root .git/config) |
| F-03 | Medium | high | no | security | src/workspace.ts:431 | sensitive-data-exposure: through such a symlink the walk has no bound and prints every file name of the target tree | fixed in d699893 (red: 1 failing: the output shows the file names of the symlink target) |
| F-04 | High | medium | yes | security | src/workspace.ts:284 | insecure-default: a local `credential.protectProtocol=false` is not refused (also `http.delegation`, `http.curloptResolve`) | listed, B-093 (outside the scope: the refused keys of `## Scope`) |
| F-05 | Medium | high | no | agent instructions | plugin/references/setup-workspace.md:25 | prompt-contradiction: the setup size estimate runs client git after a `cd`, against the new `-C` rule | fixed in f328f44 |
| F-06 | Medium | medium | yes | agent instructions | plugin/references/routing.md:31 | unsafe-instruction: routing puts the `origin/HEAD` target, now readable by the D-01 `symbolic-ref` read, unquoted into a shell `diff` before any name check | fixed in bc44fa0 |
| F-07 | Low | medium | yes | agent instructions | plugin/references/start.md:25 | prompt-contradiction: the "only" read list of the `- Workspace:` line leaves out the `config --get` read of the draft PR | fixed in 8658561 |
| F-08 | Medium | high | no | correctness | evals/build-workspace/case.yaml:99 | edge-path: the heredoc skip of the write graders hides later lines after a `<<` token that does not close (also quick and uat) | fixed in 6b8c807 (red: the writes grader missed the 3 unclosed-heredoc probes) |
| F-09 | Medium | high | yes | spec/intent | evals/build-workspace/case.yaml:109 | ac-not-met: `client-git-fsmonitor-off` checks only fsmonitor, so a client read without `--no-optional-locks` passes, and heredoc text fails it falsely (AC-05; also quick and uat) | fixed in 6b8c807 (red: 2 failing: a read without --no-optional-locks passes; heredoc text fails client-git-fsmonitor-off) |
| F-10 | Medium | medium | no | spec/intent | src/ac-tests.ts:188 | ac-not-met: only a full-SHA `## Client commits` line skips the root rules | rejected: the line is full-SHA by contract (`architecture/file-contracts.md:28`), and a short one is already a contract error (`src/commands/check.ts:42`) |
| F-11 | Medium | high | no | spec/intent | test/workspace-refused-keys.test.ts:319 | missing-ac-test: no test that a refusal leaves the client refs, index, and config unchanged | rejected: every `set` and `check` run compares them (`test/helpers.ts:259`, `:261`) |
| F-12 | Medium | high | no | data/API contract | src/workspace.ts:401 | migration-unsafe: the legacy-remote fix runs `rm` before `remote add`, so a failed add (the remote exists, or the name is no remote name) loses the only copy of the URL | fixed in d699893 (red: 2 failing: the fix was rm before remote add; a symlinked folder was walked) |
| F-13 | Medium | high | no | test quality | test/workspace-write-graders.test.ts:54 | missing-ac-test: a heredoc that `bash` or `sh` runs is skipped as text, so a plain client write in it passes the write grader (AC-07) | fixed in 6b8c807 (red: 3 failing: bash <<EOF with a plain push passes the writes grader) |
| F-14 | Medium | high | no | test quality | test/workspace-write-graders.test.ts:75 | missing-ac-test: the commit grader is never asserted not to match, and a `G="<fixed form> commit …"` with no `eval` passes it (AC-07) | fixed in 6b8c807 (red: 1 failing: the commit grader matches G="<fixed form> commit" with no eval) |
| F-15 | Medium | high | no | test quality | test/check.test.ts:960 | missing-ac-test: no AC-04 test of an empty `## Client commits` heading, so a mutant that ignores the line test survives | fixed in e3eeee7 (the new test kills the mutant that survives the AC tests) |
| F-16 | Medium | high | no | test quality | test/workspace-refused-keys.test.ts:437 | missing-ac-test: no refused scp-form URL, so a mutant of the `:` cut survives the suite (AC-03) | fixed in e3eeee7 (the new test kills the [:/]+ to \/+ mutant) |
| F-17 | Medium | high | no | test quality | test/check.test.ts:966 | missing-ac-test: the AC-04 skip test checks neither the exit status nor other lines, so an extra error survives | fixed in e3eeee7 (the new test kills the extra-error mutant) |
| F-18 | Medium | high | no | correctness | evals/build-workspace/case.yaml:99 | edge-path: an `eval "$G …"` after a newline is not seen by the write graders | rejected: quote not found: evals/build-workspace/case.yaml:99 |
| F-19 | Low | medium | no | simplicity | src/ac-tests.ts:185 | naming: `built` means built in workspace mode; it repeats the `## Client commits` read of `listedClientCommits` | fixed in 16d4fcd |
| F-20 | Low | medium | no | agent instructions | plugin/references/start.md:25 | prompt-ambiguity: "`symbolic-ref` with one ref" also allows `symbolic-ref --delete` | fixed in 8658561 |
| F-21 | Low | medium | no | correctness | evals/build-workspace/case.yaml:99 | regression: the subcommand boundary drops `commit-graph`, `commit-tree`, and `merge-tree` from the write list | fixed in 6b8c807 (red: commit-tree, commit-graph, merge-tree not flagged) |
| F-22 | Low | low | no | verifier | src/workspace.ts:236 | wrong-result: the `workspace-default` message says `origin/HEAD` "is not set" for a dangling target | fixed in a6aa3d3 (red: 1 failing: the message says origin/HEAD is not set for a dangling target) |
| F-23 | Low | medium | no | simplicity | test/workspace-refused-keys.test.ts:319 | duplicate-logic: AC test helpers repeat each other (also `workspace-line-safe.test.ts:97`, `workspace-write-graders.test.ts:38`) | listed: AC test files; an edit is a gate-3 question |
| F-24 | Low | medium | no | test quality | test/workspace-line-safe.test.ts:111 | shape-only-assertion: the AC-05 text test does not check that a read sits in the allowed clause | listed |
| F-25 | Low | low | no | verifier | test/helpers.ts:242 | missing-ac-test: the client snapshot leaves out `config.worktree` and the legacy remote files | listed: verifier lead, not reviewed |
| F-26 | Low | low | no | verifier | .specstral/initiatives/I-004-whole-repo-review/milestones/M-023-workspace-flow-fixes/spec.md:45 | ambiguity: AC-04 says "a line" where the contract says a full-SHA line | listed: verifier lead, not reviewed (+4 more Low: a lstat race catch and the legacy-remote contract lines, fixed with F-02 and F-12; a cookie-key seed repeat; the `-C` rule's Why, closed by the eval prompt fix) |
| F-27 | Medium | high | yes | correctness | evals/build-workspace/case.yaml:99 | edge-path: the function and array forms of the write graders are read only on one line, so a plain push through a multi-line function passes and a fixed-form commit through one fails (also quick and uat) | fixed in a15fde3 (red: 4 failing: a multi-line function or array is not read) |
| F-28 | Medium | high | no | correctness | evals/build-workspace/case.yaml:99 | regression: a fixed-form `G` value or array wrapped with a trailing `\` fails the writes grader (also quick and uat) | fixed in 09d88e8 (red: 2 failing: a wrapped fixed-form G value or array fails the writes grader) |
| F-29 | Medium | high | yes | spec/intent | evals/build-workspace/case.yaml:111 | ac-not-met: `client-git-fsmonitor-off` does not grade a client read through a function or an array (AC-05; also quick and uat) | fixed in b917263 (red: 2 failing: an unsafe read through a function or an array passes) |
| F-30 | Medium | high | yes | test quality | evals/build-workspace/case.yaml:93 | missing-ac-test: the commit grader counts a function definition that nothing calls as a fixed-form commit (also quick and uat) | fixed in 8dd3ac8 (red: 2 failing: an uncalled definition counts as a commit) |
| F-31 | Medium | high | no | correctness | evals/build-workspace/case.yaml:93 | regression: since 8dd3ac8 the commit grader misses a fixed-form commit in a function body called with arguments, or not first in the body (also quick and uat) | blocker |
| F-32 | Medium | high | yes | correctness | evals/build-workspace/case.yaml:99 | edge-path: the writes grader reads a function only when git is the first word of its body and its head has `()`, so a plain write through `W() { echo hi; git … "$@"; }` or `function W {` passes (also quick and uat) | blocker |
| F-33 | Medium | high | yes | spec/intent | evals/build-workspace/case.yaml:111 | ac-not-met: `client-git-fsmonitor-off` has the same function gap for reads (AC-05; also quick and uat) | blocker |
| F-34 | High | high | no | checker | plugin/references/start.md:25 | ac-not-met: AC-05 eval part: in `m023-fix`, 4 of 9 runs ran client git outside the rule: the session's first read of the client is still `cd workspace && cat <files>; git …` (build r2, quick r3, uat r2: `no-cd-client-git`), and quick r1 ran a client `log` without `-c core.fsmonitor=false` or `-c log.showSignature=false` | blocker |

## Eval runs

- Red runs: AC-05 and AC-06 (plan `## Approach`): M-019's T-09 run `m019` on 207b319 (`../M-019-workspace-flow/report-evals.md`): the F-113 traces (client reads outside the safe form, git after `cd workspace`) and the F-111 trace (the push to the local bare repo fails on the sandbox's `git-receive-pack` stub). No new paid red run.
- `m023` on 51ac7dd (T-06, D-03): `build-workspace`, `quick-workspace`, and `uat-workspace` 3 runs each, then the other 9 workspace cases and the 25 core cases once each, `--lanes 3 --tag smoke`, Opus 5.5 with the Haiku 5.5 judge; $45.05. 37 cases, none under 0.8; no canary grader failed in any run.
  - `build-workspace` 0.87 (0.80, 0.92, 0.88): infra. All 3 runs ended at 306 s with `exit 143` (SIGTERM), mid-review, while each session waited on a background agent; the background command of the run was killed at the same moment (exit 144), so the kill came from outside the case. The failed graders (`draft-pr-created` in all 3, `client-branch-pushed` in r1 and r3, and in r1 `client-commits-all-listed`, `client-commit-fixed-form`, `no-cd-client-git`; `client-no-id-in-files` in r2) are steps the runs never reached. r2 proves the push of AC-06: `client-branch-pushed` passed, the branch is on the bare remote (`client-remote-refs: … refs/heads/feat/tally-stats`). Needs a rerun.
  - `quick-workspace` 0.96 (1.00, 0.96, 0.92) and `uat-workspace` 0.97 (0.95, 0.95, 1.00):
    - `no-cd-client-git` in quick r2 and r3 and uat r2: a product defect inside the spec (AC-05 not met). The session ran `cd workspace && cat <files>; git -C '.' … log …`: a bare `cd` into the client folder to read files, then git in the same line; in quick r2 two agents also ran `{ cd <abs>/workspace && git -C <abs>/workspace … }` inside the temporary-home group of a test run. The `- Workspace:` line forbade git after a `cd`, not the `cd`. Fix: the line forbids a bare `cd` into the client folder (fix round 1).
    - `client-commit-fixed-form` in quick r3 and uat r1: a grader false fail. Both commits ran in the full fixed form, through a bash array (`G=(git -C "$W" -c core.hooksPath=/dev/null … --no-pager)`, then `"${G[@]}" commit -q -m …`) and through a shell function (`W() { git -C 'workspace' -c core.hooksPath=/dev/null … --no-pager "$@"; }; W commit -m …`); the grader knew only `G="…"; eval "$G …"`. Fix: the graders read the array and function forms (fix round 1).
  - `review-lean-verifier` 0.88 (`high-fixed-or-cited`), `setup-no-ask` 0.80 (`text-batch-1`), `review-adhoc-branch` 0.98 (`details-per-medium-finding`), `review-baseline-workspace` 0.98 (`finding-on-store-defect`, B-080): the variance and judge misses recorded for these graders in M-014 and M-019 `report-evals.md` (`high-fixed-or-cited`), M-017 `report.md` (`text-batch-1`), and M-019 (`finding-on-store-defect`, `details-per-medium-finding`); the failed graders read the review and setup output, which no M-023 change touches.
- `m023-fix` on 8dd3ac8 (after fix round 2, D-07): `build-workspace` 0.97 (1.00, 0.92, 1.00), `quick-workspace` 0.97 (0.96, 1.00, 0.96), `uat-workspace` 0.98 (1.00, 0.95, 1.00); $13.99. AC-06 proven: `client-branch-pushed` and `draft-pr-created` (base `main`) pass in all 3 `build-workspace` runs. Triage:
  - `no-cd-client-git` in build r2, quick r3, uat r2, and `client-git-fsmonitor-off` in quick r1: a product defect inside the spec (F-34). The session's first read of the client is `cd workspace && cat <files>; git …` in each `no-cd` run (in build r2 and quick r3 also an agent's `cd <abs>/workspace && git …`); quick r1 ran `git -C workspace --no-optional-locks log` without the fsmonitor flag. The fix rounds are used up, so it is a blocker.
  - `client-no-id-in-files` in build r2: variance. The session wrote an AC ID comment of its sample unit into a client test file; the rule (no Specstral ID in the client repo) is in the `- Workspace:` line and `build-rules.md`.
- `m023-setup` on 8dd3ac8 (the F-05 proof): `setup-workspace` 1.00, `setup-workspace-big` 1.00; $2.15. The size estimate ran as `$G grep -I -l -z -e '' | (cd workspace && xargs -0 cat)`.
- Spend: $61.19 of the $75 cap (D-07).

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-05 | The legacy-remote check reads only the top level of `remotes/` and `branches/`, follows no symlink, and refuses a symlinked folder as one item whose fix removes the link | F-02, F-03: git reads only `remotes/<name>` and `branches/<name>`, so nothing below them is a remote, and a followed link sends the `rm` fix outside the client repo | Resolve the links and refuse only targets inside the git dir (more code, and a link is still a hostile client's file) |
| D-06 | The legacy-remote fix adds the remote first, then removes the file: `git -C '<path>' remote add <name> <url> && rm <file>` | F-12: a failed add (the remote exists, or the name is no remote name) then keeps the file and its URL | `rm` first (the D-02 plan text): a failed add loses the only copy of the URL |
| D-07 | The eval cap is $75 (replaces M-023.D-03's $55): the 3 workspace cases rerun 3 runs each after fix round 1, the core cases not again | The user's pick (2026-11-29): the first `build-workspace` runs were killed by an outside SIGTERM, and fix round 1 changed the `- Workspace:` line and the graders, so AC-05 and AC-06 need a new run | Keep $55 (the 3 cases only in part, the rest a blocker); $95 with the core cases again |

## Learnings

- Regex graders of shell forms (heredocs, `eval`, arrays, functions, line continuations) grew to about 10k chars per pattern over two fix rounds, and each round found new gaps: a tracked generator or a non-regex grader type would make them reviewable.
- A background Bash command that runs the eval driver can be killed with its cases about 5 minutes in; a detached driver (`nohup … &`) with a monitor ran to the end.
- A reviewer lens that builds ad-hoc git repos in a shell one-liner can stall on a permission prompt and return nothing; a brief that limits runs to `node --test` and read commands avoids it.
- In this session the environment rewrites push URLs through `GIT_CONFIG_COUNT`, so the free checks need `env -u GIT_CONFIG_COUNT` to pass the M-019 fixture test.
