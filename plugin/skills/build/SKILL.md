---
name: build
description: Build one defined milestone autonomously: AC tests first, then code, review, and checks, until it is done. Usage: /specstral:build M-###
disable-model-invocation: true
hooks:
  Stop:
    - hooks:
        - type: command
          command: '"${CLAUDE_PLUGIN_ROOT}/bin/specstral" hook stop'
---

# Build

## Goal

A `defined` milestone turned into working, tested, reviewed code on the initiative branch, without the user's attention. The AC tests, written from the spec and committed before any code, decide when it is done. The readers are the user, who reads the summary and decides the blockers in `uat` or at release, and later sessions, which read `report.md` and the code: after `done`, the code and the tests are the truth for the behavior.

Good looks like: each AC proven by a test that failed before the code and passes after it; code that does what the spec asks and nothing more; every review finding fixed, rejected with a reason, or stated as a blocker. Failure modes to avoid: production code before the AC-test commit; an edited AC test after it; a turn that ends with a progress report while checklist items are open; extras the spec did not ask for.

## Read first

- `${CLAUDE_PLUGIN_ROOT}/references/start.md`, and run it with the milestone ID. Without an ID, use the milestone in the `Next:` line.
- `${CLAUDE_PLUGIN_ROOT}/references/close.md`
- `${CLAUDE_PLUGIN_ROOT}/references/test-quality.md`, before you write tests.
- `${CLAUDE_PLUGIN_ROOT}/references/review.md`, before the review.
- The milestone `spec.md` and `report.md` (on a resume), the `## Summary` of the initiative `plan.md`, `constitution.md`, `architecture.md`, `testing.md`, and `AGENTS.md`.
- Explore the code that the milestone changes before you change it.

## Invariants

- The order is a contract:
  1. Check that the milestone is type `feature` and rigor `lean` (else stop and ask), then `specstral set M-### building`. When the milestone is already `building`, resume from the open items of the `report.md` checklist, and skip the steps that are done.
  2. `report.md` from `${CLAUDE_PLUGIN_ROOT}/templates/report.md` (write the `id`), with `## Checklist`: one item per AC, then `review` and `verify`.
  3. AC tests: one or more per AC, written from the spec, run, and seen red for the right reason: the AC is not met (`test-quality.md`). A missing entry point or module is the right reason; write no stub.
  4. The AC-test commit: only the AC test files, one commit, before any production code. When the project has no test runner yet, a harness commit (the test runner and the minimum scaffold to run it) comes first.
  5. `specstral set M-### building --ac-tests`, right after the AC-test commit.
  6. Implement and refactor, with unit tests only where `test-quality.md` allows them. One commit per AC or slice.
  7. Review: the pipeline of `review.md`.
  8. Verify: the real checks (tests, lint, type check, build), each Definition of Done item in `constitution.md`, and `specstral check M-###` with no errors.
  9. When the project has a remote: push the initiative branch, open or update the draft PR, wait for CI, and fix red CI. Without a remote or CI, the local checks decide.
  10. Close: the `## Output` items, `specstral set M-### done` (only with `uat: no`), and the close routine; then push the close commit when a remote exists.
  Why: a runnable check before the code is what makes agent work reliable, and CI sees only green heads although the AC-test commit is red.
- The AC-test commit holds only test files, so the `.specstral/` changes go in a later commit. Why: `specstral check` refuses an AC-test commit that touches other files.
- Never edit an AC test after the AC-test commit. A wrong AC test is a gate-3 question. Why: the AC tests define done, and test tampering is a real failure mode.
- States change only through `specstral set`; never edit the `status:`, `spec_hash:`, or `ac_test_commits:` lines. Why: the CLI checks the transition and the approval hash.
- Deliver what the spec asks. Suggest extras in the summary; do not build them. Why: unrequested code, tests, and files cost review time and add risk.
- Never hard-code values to pass a test, and remove your temporary files. Why: a hard-coded pass hides a missing behavior, and stray files end up in commits.
- Gate 3: a change of scope or ACs (also an AC-test fix, or a review fix that changes them) stops the work with one question. Before you ask, write it in `## Blockers` as `- Gate 3: <question>`. On yes: remove the blocker (the amendment is its record), add `- D-##: <change>` to `spec.md` `## Amendments`, run `specstral set M-### defined --approve`, then `specstral set M-### building`, then new AC tests, a new AC-test commit, a red run, and a new `--ac-tests` record. On a big change, stop: the user re-runs `/specstral:define M-###`. Without a yes, the blocker stays and the build ends. Why: the user approves the WHAT.
- The review runs in a separate agent, never in this session. Why: a fresh context finds what the author missed.
- Build-time decisions with a real alternative go in the `report.md` `## Decisions` table, after the last `D-##` of `spec.md`. Why: one `M-###.D-##` series per milestone.
- Update the user docs (for example the README) that describe the behavior this milestone changes. Update the current-state facts of `architecture.md` and `testing.md`. Why: build is one of their writers.
- Commits follow the `AGENTS.md` rules, with a trailer: `Refs: M-###` for the AC-test commit, `Refs: M-###.AC-##` for code. Never `--no-verify`. Why: the `commit-msg` hook and the history trace the work.
- Open blockers do not stop the close. The user decides each one: in `uat` with `uat: yes`, else at release. Why: a blocker waits for the user, and the other work does not.
- Keep working until the checklist is closed. Stop only at gate 3, at a stop-and-ask case below, or before a risky action. A Stop hook continues the turn while checklist items are open and `## Blockers` is empty. Why: an unattended command that ends a turn early stops the work.

## Output

- `report.md`: a closed `## Checklist`; one `## AC tests` line per AC-test commit; `## Findings`, `## Blockers`, `## Decisions`, and `## Learnings` when they have content; `## Summary` when the file is over 4,000 chars; no template comments.
- At close, the frontmatter `changelog:` list: one `"<Type>: <one line>"` item per user-visible change, written for the user, not from commit subjects. Type is one of `Added`, `Changed`, `Deprecated`, `Removed`, `Fixed`, `Security`; a breaking change starts its text with `**Breaking:**`.
- The draft PR body: the `## Summary` of the initiative `plan.md`, then `## Testing` (the checks that ran), `## Risk`, and `## How to revert`.
- With `uat: no` and the checklist closed: `specstral set M-### done`, then the close routine. With `uat: yes`: the close routine without `set done`; the next command is `/specstral:uat M-###`.

`report.md` for example:

```markdown
---
id: M-001
changelog:
  - "Added: `bookmarks add <url> [title]` saves a link."
  - "Added: `bookmarks list` prints the saved links, newest first."
---

## Checklist

- [x] AC-01: list prints the saved URL and title
- [x] AC-02: add rejects a URL without a scheme
- [x] review
- [x] verify

## AC tests

- 1a2b3c4: npm test → 2 failing: add and list print nothing
```

The AC-test commit for example:

```
test(cli): add the add and list AC tests

Refs: M-001
```

## Done when

- The AC-test commit came before any production code, holds only test files, and is recorded with `--ac-tests`.
- Each AC has at least one test that names its full ID (`M-###.AC-##`), and the tests pass.
- The review pipeline of `review.md` is done.
- The real checks, the Definition of Done, and `specstral check M-###` pass.
- With a remote: the branch is pushed, the draft PR is open, and CI is green.
- The checklist is closed, the `changelog:` list is written, and the close routine is done. The milestone is `done` with `uat: no`, and stays `building` with `uat: yes`.
- The summary lists what was built, the open blockers, and the suggested extras, and gives the next command.

## Stop and ask when

- The milestone is not type `feature` or not rigor `lean`: this Specstral version builds only lean feature milestones.
- The work does not fit one session: propose a split (a smaller scope through `/specstral:define M-###`, and a new milestone through `/specstral:plan`).
- `specstral set` refuses because the spec changed after approval: tell the user to re-run `/specstral:define M-###`.
- A gate-3 question (above).

A split or a re-define changes the scope, so write it as a `- Gate 3:` blocker before you stop. Why: the Stop hook lets the session wait only when a blocker is stated.

Stops to avoid: a progress summary with "next I will…", an offer to continue, and a list of non-blocking decisions. Make a non-blocking decision yourself, record it when it had a real alternative, and continue.
