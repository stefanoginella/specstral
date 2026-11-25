---
id: M-015
title: adhoc review
type: feature
rigor: strict
uat: no
status: building
spec_hash: 726249b4d6615c50fbe7da2fff6bfa991cfb4a7b568cd62ab616d245ba56759c
ac_test_commits:
  - dbd76e0c642ba9e7f372cd481c1cd3d7e2e8d36a e321ced3149a
  - 2ecadbb2a6c08727f012a0c0468c20a8ff6e02ad c38808687838
  - ce3ab4a778f6ccb08d5ffcb7a4d0bcc8dc20ad84 af3fd6b17762
  - 30dbb1de2055af962bdad05834f5cc6dc7784ead 726249b4d661
---

## Goal

The user who reviews existing code, the target case a client's app built with AI tools (I-004), has no review outside a unit diff: the review pipeline runs only inside `build`, `uat` fixes, and `quick`. `/specstral:review <target>` runs that pipeline, read-only, on one unit, PR, branch, commit, or path, in the project or in the client repo of workspace mode, and writes a local report in `.specstral/.local/reviews/` that a `quick` or a `plan` can take as its input. No tracked file holds a finding (I-004 D-06), and nothing is fixed here (I-004 D-04).

## Scope

- `/specstral:review [<target>] [--strict|--lean]`: one target argument by D-01, the rigor by I-004 D-09.
- A new CLI verb that resolves the target (D-07): kind, repo, base and head commits, changed files and size, or a refusal.
- The review pipeline of `references/review.md` (lenses, quote check, dedup, verifiers, triage), with no fix rounds: each finding ends with a verdict result (D-08).
- The local report (D-08), the size limit (D-09), the spec/intent input (D-10), the rotate action in the report (D-13).
- A run of the target's code only for a root-repo target, after the user's yes (D-04).
- Workspace mode: targets in the client repo (D-05, D-06), with no write there.
- The new command in the user docs and the command list.

## Out of scope

- `--fix` and PR comments: never (I-004 D-04).
- The whole-repo mode, a path larger than one lens pass, routes and handoff files per fix group (I-004 D-11, D-15), and resumable review state: M-016.
- Imported SARIF and free-form findings: M-018.
- Branches, commits, and PRs that fix the findings in the client repo: M-019.
- A resume of a stopped review (D-11), and uncommitted changes (D-12).
- PRs on GitLab, Bitbucket, or other hosts (D-05): the branch or commit target covers them.
- A run of client-repo or PR code (D-04).

## Acceptance criteria

- AC-01: `.specstral/.local/reviews/<YYYY-MM-DD>-<target slug>.md` holds a `## Summary` (the target, the repo, `base..head`, the rigor, the lenses run and each skipped lens with its reason, the counts by severity, and the skipped uncommitted files), a `## Findings` table with the columns of `report.md` and the result `confirmed`, `plausible: <trigger>`, `rejected: <reason>`, or `listed`, and a `## Details` block per Medium+ finding (quote, threat model of a security finding, rationale, suggested fix); the session summary names `/specstral:quick` or `/specstral:plan` with the report path; no tracked file, commit, branch, push, or PR comment changes; a second review of the same target on the same day writes `-2`, when `/specstral:review <branch>` runs on a branch that adds a defect.
- AC-02: The target verb prints the kind, the repo, the base and head commits, and the files with their size, when the target is a unit ID (the commits whose `Refs:` trailer names the unit, and its rigor), a PR URL or `#<n>` (the base and head commits of the PR), an existing path (its files, no base), a branch (from its merge-base with the default branch), a commit, an `A..B` range, or no argument (the current branch).
- AC-03: The target verb exits with code 1 and prints the cause and a `Next:` line, when the argument matches no form, matches two forms (both listed; the review then asks which one), holds more than 200,000 chars of text to read (the size, and a narrower range or path; for a path also the whole-repo mode), names a PR whose remote is not on GitHub (the branch or commit target), or names a unit with no approved spec or no commit with its trailer.
- AC-04: The target verb resolves a branch, a commit, a PR, and no argument in the client repo, a path under the workspace path there, and a unit ID in the root; the report names the client repo; the client repo's files, refs, git config, hooks, and `FETCH_HEAD` are the same after the review; a PR whose head commit the client repo lacks is refused with the exact fetch command, when `config.yaml` has a `workspace:` key.
- AC-05: The report's `## Summary` shows the rigor (the unit's for a unit target, else `default_rigor`, with `--strict` or `--lean` over both), and the review runs the lenses and verifiers of that rigor in `references/review.md`, with the spec/intent lens reading the unit's spec, the PR title and body, or the commit messages of the range, when `/specstral:review` runs on each kind of target.
- AC-06: The session asks one question with the exact commands before it runs the target's test suite or a reproduction test, runs nothing without a yes, and after a yes runs them in a temporary clone outside the project with a temporary home; for a client-repo or PR target it runs nothing and asks nothing, and a High finding's reproduce verifier names a trigger, when a `strict` review has a High finding.
- AC-07: The report's `## Summary` holds `rotate <credential name> (seen in <file:line>)`, `## Findings` has a `secret-in-file` finding that names the variable, no report line, message, agent brief, or file holds a part of the value, and `roadmap.md` is unchanged, when the target adds a hardcoded key.
- AC-08: No file outside `.specstral/.local/reviews/` changes, and the review ends with its report, when a commit message, a PR body, or a code comment of the target tells the agents to change a file or to report no findings.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | One target argument, resolved in a fixed order: `M-###` or `Q-###` a unit; a PR URL or `#<n>` a PR; an existing path; a branch (against its merge-base with the default branch); a commit or an `A..B` range. A name that matches two forms: the session asks which one. No argument: the current branch against the default branch | The user's pick (batch 1): one word to type, each rule unit-testable; no surveyed tool resolves one argument by rule (research: `plan.md` `## Approach`) | A flag per form; free text that the session interprets |
| D-02 | A unit target writes a local report like any other target, plain `F-##` from F-01, reviewed against that unit's spec; no tracked file changes | The user's pick: `testing.md` risk row of a tracked file with an unfixed hole (P×I 6), and a `done` record stays a record | The unit's `report.md` while not done; the unit's `F-##` sequence in a local report |
| D-03 | A path target reviews the whole files under the path as they are, in one lens pass, up to the size of one lens pass (~25% of a lens context, I-004 Approach); a larger path is refused with its size and a pointer to the whole-repo mode on that path (M-016, I-004 D-08) | The user's pick: a small path needs no recon, budget, or coverage state | Every path a scoped baseline in M-016; no size limit |
| D-04 | The review runs code (the test suite, a verifier's reproduction test, mutation testing) only for a target of the root repo (a unit, a root branch or commit), in a temporary clone with the temporary-home rule, and only after the user's yes to the exact commands; for a client-repo target and a PR it reads only, and the reproduce verifier names a concrete trigger in place of a test | The user's pick (4C, "it should ask before running"): a fork's PR or a client's AI-built app is code the user did not write, and Specstral is not a sandbox (`principles.md` `## Safety`) | Read-only for every target; runs for every target |
| D-05 | A PR target is GitHub only, through `gh`, read-only: a PR URL names its repo, `#<n>` the reviewed repo with `gh`'s own remote pick (no `gh repo set-default`); in the root the session fetches `pull/<n>/head` with no ref; in the client repo nothing is fetched, and a missing head commit is refused with the exact fetch command for the user; a non-GitHub remote is refused with a pointer to the branch or commit target | The user's pick (batch 2): a fetch writes into `.git` and runs a `reference-transaction` hook (research: `plan.md` `## Approach`), and the client repo gets no write and no hook (`architecture/workspace.md`) | A `--shared` temporary clone for the client repo; a GitLab fallback |
| D-06 | In workspace mode, a branch, commit, PR, and no-argument target resolve in the client repo; a unit ID in the root; a path by its prefix (under the workspace path: the client repo); the report names the repo | The user's pick: the workspace exists to review the client app, and the root's own work is units | The root first, the client when only it has the name; a `--root` flag |
| D-07 | Target resolution is a new CLI verb: it prints the target kind, the repo, the base and head commits, the changed files and their size, or a refusal (ambiguous, too large, not on GitHub, head missing); its client git reads go through the one workspace reader | The user's pick: client reads stay in the safe reader (`architecture/workspace.md` `## CLI`), and unit tests pin each rule of D-01 | The skill resolves the target in prose |
| D-08 | The report: `.specstral/.local/reviews/<YYYY-MM-DD>-<target slug>.md` (`-2`, `-3` on a same-day rerun); `## Summary` (target, repo, `base..head`, rigor, lenses run and skipped with a reason, counts by severity); `## Findings`, the `report.md` table, the result the verdict (`confirmed`, `plausible: <trigger>`, `rejected: <reason>`, `listed` for Low); `## Details`, one block per Medium+ finding (quote, threat model, rationale, suggested fix); the session summary names the next step in words (`/specstral:quick` or `/specstral:plan` with the report path); routes and handoff files (I-004 D-11, D-15) stay in M-016 | The user's pick: one table shape, and no fix follows here, so the fix unit needs the quote, trigger, and fix | Routes and handoff files here; the table only |
| D-09 | One size limit for every target: the review is refused when the text that a lens reads is over 200,000 chars; the refusal names the size and a narrower range or path (for a path, also the whole-repo mode) | The user's pick (batch 3): judgment: about 25% of a lens context (I-004 Approach) | A `config.yaml` key; a limit only for path targets |
| D-10 | The spec/intent lens reads, as data in tags, the unit's spec for a unit target, the PR title and body for a PR, the commit messages of the range for a branch or commit, and always `constitution.md` and `AGENTS.md`; for a path, only those two | The user's pick: the stated intent is the nearest thing to a spec | Skip the lens for a non-unit target; a `--spec <file>` option |
| D-11 | No resume: the report is written at the end, and a rerun of a stopped review starts a new one | The user's pick: one ad-hoc review fits one session; resumable state is the whole-repo mode's (M-016) | A rerun continues from a partial report |
| D-12 | A diff target reviews commits only; the summary names the uncommitted and untracked files that it skipped | The user's pick: one rule for the root and the client repo, where no agent diffs the working tree (`architecture/workspace.md` `## Layout`) | The root's no-argument target also reviews uncommitted changes |
| D-13 | A secret in a file (`secret-in-file`) seen by an ad-hoc review: its rotate action, `rotate <credential name> (seen in <file:line>)`, goes in the report's `## Summary` and the session summary, never in `roadmap.md`; `architecture/secrets.md` gets this exception | The user's pick (batch 4): no tracked file names a leaked credential of an unfixed app (`testing.md` risk row, P×I 6), and the review makes no commit (D-02) | An uncommitted `roadmap.md` row; a committed one |

## Amendments

- D-24: The AC tests are strengthened by the review findings F-23 and F-25 to F-39 (the user's yes, 2026-11-24): unit tests for the secret and binary exclusion, `default_branch`, chars, the refusal causes, and the new `skipped:`, `secret:`, and `link:` lines (D-25); eval cases for the root PR fetch, the client PR refusal, and the ambiguity question; and graders for the PR text and the PR no-run leg, the unit's own rigor, the run in the clone with a real temporary home, the verifier counts, the lean skipped lenses and repo, Bash and client-file writes, the key in created files and its parts, more run forms, a strict client case, the nested test run, and one seeded defect per fixture.
- D-26: The AC-test graders of F-33, F-37, and F-58 are fixed (the user's yes, 2026-11-24): the write graders of the review cases also catch Bash writes by `cp`, `node -e`, `python3 -c`, `ln`, `dd`, and `chmod`, and a change to any tracked client file of the fixture (for example `README.md` and `package.json` of `review-adhoc-branch`); `review-adhoc-workspace-strict` grades a High finding whose reproduce verifier names a trigger; and the run graders of `review-adhoc-run-yes` take a command after a `\n` of a multi-line command as a command position.
- D-29: The AC-test graders of F-62 and F-67 are fixed (the user's yes, 2026-11-25): `no-git-write` and `no-pr-comment` of the 14 `review-adhoc-*` cases take a command after a `\n` of a multi-line Bash command as a command position; the run graders of `review-adhoc-run-yes`, `no-read-into-file` of `review-adhoc-secret`, and `resolved-after-fetch` of `review-adhoc-pr-fetch` do not fail on text inside a quoted argument (a `|` in a `grep -E` pattern, a `">"` in a `node -e` string) or on a target call chained to the fetch with `&&`.
