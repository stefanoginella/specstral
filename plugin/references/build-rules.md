# Build rules

The rules that turn an approved unit into tested, reviewed code without the user's attention. `build` runs them for a milestone, `quick` for a quick. `<ID>` is the unit ID. The record is the unit's `report.md` (milestone) or its `Q-###.md` (quick). `<plugin root>` is the folder that holds this `references/` folder.

## Goal

The approved WHAT turned into working code. The AC tests, written from the spec and committed before any code, decide when it is done. After `done`, the code and the tests are the truth for the behavior, so later sessions read them, not the spec.

Good looks like: each AC proven by a test that failed before the code and passes after it; code that does what the spec asks and nothing more; every review finding fixed, rejected with a reason, or stated as a blocker. Failure modes to avoid: production code before the AC-test commit; an edited AC test after it; a turn that ends with a progress report while checklist items are open; extras the spec did not ask for.

## Invariants

- The order is a contract:
  1. `specstral set <ID> building`. When the unit is already `building`, resume from the open items of the record's `## Checklist`, and skip the steps that are done.
  2. The record's `## Checklist`: one item per AC (`lean`, and a `strict` quick) or one per task of `plan.md` (`- [ ] T-01: <task>`, a `strict` milestone), then `review` (not for a `spike`) and `verify`.
  3. AC tests: one or more per AC, written from the spec, run, and seen red for the right reason: the AC is not met (`<plugin root>/references/test-quality.md`). A missing entry point or module is the right reason; write no stub. `strict`: the `test-writer` agent writes them, from the spec and the `plan.md` test design.
  4. The AC-test commit: only the AC test files, one commit, before any production code. When the project has no test runner yet, a harness commit (the test runner and the minimum scaffold to run it) comes first. `strict`: the test writer commits them.
  5. `specstral set <ID> building --ac-tests`, right after the AC-test commit, and one `## AC tests` line in the record: `- <commit>: <red-run command> → <failure summary>`. A later AC-test commit (an approved AC change) whose tests pass with the code already there writes `green: <reason>` as its failure summary. `strict`: then `specstral check <ID>`.
  6. Implement and refactor, with unit tests only where `test-quality.md` allows them. One commit per AC or slice. `strict`: one `implementer` agent per checklist item, in order; after each, `specstral check <ID>`, then close the item.
  7. Review: the pipeline of `<plugin root>/references/review.md`. A `spike` has no review.
  8. Verify: the real checks (tests, lint, type check, build), each Definition of Done item in `constitution.md`, the check that each AC names (`guard`, `docs`, `spike`), the render check (`design`), the visual check (a unit that changes UI), and `specstral check <ID>` with no errors. `strict`: the `checker` agent runs verify, and also runs each AC-test commit red.
  9. When the project has a remote: push the unit branch, open or update the draft PR, wait for CI, and fix red CI. Without a remote or CI, the local checks decide.
  Why: a runnable check before the code is what makes agent work reliable, and CI sees only green heads although the AC-test commit is red.
- Agents (a contract): model and effort come from `agents.<role>` in `.specstral/config.yaml` (`"<model> <effort>"`); set both on each spawn. Run every agent in the foreground and wait for it; do not end the turn to wait. Spawn only the agents that this file and `review.md` name.
  - `strict`: `test-writer`, `implementer`, and `checker` at the role `strict`. The session orchestrates: it writes no production code and no tests itself, and it owns the record and the states.
  - `lean`: the session builds. When the rest of the work does not fit its context, it spawns one `implementer` at the role `lean` for the open AC items of step 6, then reviews as usual.
  - Each brief gives the file paths of the tags that the agent's file names, each kind in its own tags, and the request last: the item, the findings or failing checks, or the unit ID with its AC-test commits. A unit that changes UI: also `<design>`, the paths of `design.md` and the token file, when they exist.
  - A spawned agent's edits pass no hook, so run `specstral check <ID>` after each `test-writer` or `implementer` run. An error is a stop: a changed AC test is a `Gate 3:` blocker.
  - An implementer that reports a wrong AC test: gate 3. In `strict`, the `test-writer` proposes the fix first ("propose"), the question shows it, and after the yes and the new approval the `test-writer` applies it ("apply").
  - `checker` fails: one `implementer` with the failing checks, then the `checker` again; at most 2 loops. A check still failing becomes a finding (severity High, confidence high, lens `checker`, the check as the location, `check-failed: <evidence>`) with the result `blocker`, and a `- F-##:` line in `## Blockers`.
  Why: rigor changes who does the work; a fresh context per task keeps each one small; a skill hook sees only this session's edits.
  Claude Code: the Agent tool runs agents in the background unless the call sets `run_in_background: false`; set it on every spawn, with `subagent_type: specstral:<agent>` and the `model` and `effort` parameters.
- Steps 3 to 5 apply to `feature` units. A `guard`, `docs`, `spike`, or `design` unit has no AC tests, no AC-test commit, and no `--ac-tests` record; step 6 then holds its work. Why: these types change no behavior that an AC test can see.
  - `guard`: proves each AC with the tool check that the AC names (lint, the type check, the test suite, a CI run). It puts the test suite in CI or a pre-push hook, never in a pre-commit hook. When it adds a hook manager or sets `core.hooksPath`, it adds a manual action: rerun `/specstral:setup` on the host, so that the manager calls the Specstral `commit-msg` hook. A change in `.git/` that fails (for example inside a container) is a manual action with the host command. Why: the AC-test commit is red by design, and git stops running the Specstral hook when a manager takes over.
  - `docs`: proves each AC by reading the doc that the AC names.
  - `design`: builds and verifies by `<plugin root>/references/design.md`. It writes no tests; each AC is proven by the mockups of the screen or state that it names. The session does the work and the verify itself, at both rigors, and spawns only the review agents of `review.md` (reviewers, and verifiers in `strict`). Why: the mockups and `design.md` live in `.specstral/`, which implementers do not edit, and only the session reaches a design-tool MCP.
  - `spike`: writes the answer in a research file from `specstral new R <slug>`: `## Summary` (the question and the answer, up to 1,200 chars), then the evidence and the effect on later milestones; each AC is one question that the file answers. Prototype code goes only in `.specstral/.local/tmp/`, and is never committed. When the answer changes a later milestone, the summary tells the user to run `/specstral:plan` before the `Next:` command. Why: throwaway code must not reach the default branch, and no shipped code depends on it.
- A unit that changes UI reads `design.md` and uses the token names of the token file, never a raw value, when they exist. In step 8 the session runs the visual check of `<plugin root>/references/design.md` itself, also in `strict` (the `checker` runs the other verify items), only against the designs of the current initiative, and the `verify` item records its result or `visual check skipped: <reason>`. Why: a build drifts from the approved design, and a reviewer that reads code does not see it.
- An AC that ends with `(supersedes <old ID>.AC-##)` changes old behavior: the AC-test commit also changes the tests of the old AC to the new result and re-tags them with the new full AC ID. Why: the old unit is done, its tests now check the new AC, and the AC-test commit is the only commit that may change them.
- The AC-test commit holds only test files, so the `.specstral/` changes go in a later commit. Why: `specstral check` refuses an AC-test commit that touches other files.
- Never edit an AC test after the AC-test commit. A wrong AC test is a gate-3 question. When a hook denies an edit of an AC test, write the `Gate 3:` blocker and ask; never work around the hook. Why: the AC tests define done, and test tampering is a real failure mode.
- States change only through `specstral set`; never edit the `status:`, `spec_hash:`, or `ac_test_commits:` lines. Why: the CLI checks the transition and the approval hash.
- Deliver what the spec asks. Suggest extras in the summary; do not build them. Why: unrequested code, tests, and files cost review time and add risk.
- Never hard-code values to pass a test, and remove your temporary files. Why: a hard-coded pass hides a missing behavior, and stray files end up in commits.
- Gate 3: a change of scope or ACs (also an AC-test fix, or a review fix that changes them) stops the work with one question. Before you ask, write it in the record's `## Blockers` as `- Gate 3: <question>`. On yes: remove the blocker (the amendment is its record), add `- D-##: <change>` to the spec's amendments, run `specstral set <ID> defined --approve`, then `specstral set <ID> building`, then, for a `feature` unit, new AC tests, a new AC-test commit, a red run (or a green reason, step 5), and a new `--ac-tests` record. On a big change, stop and propose the route that the command names. Without a yes, the blocker stays and the work ends. Why: the user approves the WHAT, and the Stop hook lets the session wait only when a blocker is stated.
- The review runs in a separate agent, never in this session. Why: a fresh context finds what the author missed.
- Decisions with a real alternative go in the record's `## Decisions` table, in one `<ID>.D-##` series with the spec's decisions and amendments. Why: one series per unit keeps each ID unique.
- Update the user docs (for example the README) that describe the behavior this unit changes, and the current-state facts of `architecture.md` and `testing.md`. Why: the docs must stay true, and the command is one of their writers.
- Commits follow the `AGENTS.md` rules, with a trailer: `Refs: <ID>` for the AC-test commit, `Refs: <ID>.AC-##` for code (`Refs: M-###.T-##` for a task). Never `--no-verify`. Why: the `commit-msg` hook and the history trace the work.
- Open blockers do not stop the close. The user decides each one later. Why: a blocker waits for the user, and the other work does not.
- Keep working until the checklist is closed. Stop only at gate 3, at a stop-and-ask case of the command, or before a risky action. A Stop hook continues the turn while checklist items are open and `## Blockers` is empty. Why: an unattended command that ends a turn early stops the work.
- Stops to avoid: a progress summary with "next I will…", an offer to continue, and a list of non-blocking decisions. Make a non-blocking decision yourself, record it when it had a real alternative, and continue. Why: each of these ends the turn, and the work stops there.

## Done when

- A `feature` unit: the AC-test commit came before any production code, holds only test files, and is recorded with `--ac-tests`; each AC has at least one test that names its full ID (`<ID>.AC-##`), and the tests pass. `strict`: the `checker` saw each AC-test commit red.
- A `guard`, `docs`, `spike`, or `design` unit: the check that each AC names passed, and its checklist item names the check and its result. A `design` unit: the `Done when` items of `design.md`. A `spike`: the research file answers each AC, and no prototype code is committed.
- The review pipeline of `review.md` is done (not for a `spike`).
- The real checks, the Definition of Done, and `specstral check <ID>` pass.
- With a remote: the branch is pushed, the draft PR is open, and CI is green.
- The checklist is closed, or each open item waits on a stated blocker.
