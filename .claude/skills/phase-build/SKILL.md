---
name: phase-build
description: Build one phase from its approved phase brief, review it, and merge it after approval.
disable-model-invocation: true
argument-hint: <phase, for example 1a>
---

# Phase build: Phase $ARGUMENTS

## Goal

Deliver Phase $ARGUMENTS of `docs/dev/implementation-plan.md` from its approved brief: its scope, its reminders, its invariants, and its "Done when" list. The session ends with the merge to `main`, after the user approves it. The user decides the merge from the phase summary, so the summary gives facts with evidence (test output, eval score, file:line).

## Read first

1. The brief: `docs/dev/phases/phase-<n>.md`, on the phase branch. When it is missing, stop and tell the user to run `/phase-spec <n>`.
2. The phase section in `implementation-plan.md`.
3. The `spec.md` sections that the brief and the phase name.
4. `docs/dev/tests.md`.
5. The code that the phase changes. Explore it before you change it.

## Invariants

- Build the slices of the brief in order, one commit each. Why: the user approved this plan.
- When the code shows that the brief is wrong in a detail (a file name, a slice order), fix the brief in the next commit and list the change in the summary. When the fix touches scope, a decision, or the spec, stop and ask. Why: the user approved the scope, not the details.
- Keep working until the "Done when" list is closed. Stop only at a stop-and-ask case. Stops to avoid: a progress summary with "next I will…", an offer to continue, a list of non-blocking decisions. Why: a turn that ends with a report stops the work.
- Run the tests that `tests.md` and the brief's test plan name: the free checks before each commit; the smoke cases that the phase reaches (`tests.md` Reach) at the end when the phase touches `plugin/` or `evals/`; the manual check at the end when the phase changes a command.

## Review

- A fresh Opus agent reviews the phase branch diff against `main`. Its brief: the phase section, the spec sections it names, `AGENTS.md`, `tests.md`, and the diff. Do not give it the phase brief or your own conclusions. Why: an independent read finds what you missed.
- Lenses: spec/intent, correctness, security, simplicity, prompt rules (spec §2.5), privacy (`AGENTS.md`).
- The reviewer reports all findings, with severity, confidence, location, and evidence. The session triages them: fix in-scope Medium+ findings that have evidence, and trivial Low ones. Reject the others with a reason that cites the code or the spec.
- Max 2 fix rounds. A re-review checks only the fix diff: does it close the finding, and does it add a new Medium+ finding? Findings still open after round 2 go to the user.

## Done when

- [ ] Every item of the phase's "Done when" list is true, and each reminder is handled.
- [ ] `npm run check` passes.
- [ ] The reached smoke cases pass the threshold (when the phase touches `plugin/` or `evals/`).
- [ ] The review findings are fixed, rejected with a reason, or decided by the user.
- [ ] `spec.md` is true for everything the phase built.
- [ ] The phase status is `done` in `implementation-plan.md`, and its Notes line has the facts that later phases need.
- [ ] The brief is deleted in the last commit before the merge. Why: git keeps it, and a stale brief misleads later sessions.
- [ ] Each suggested extra and open item is a Reminder of the phase that owns it in `implementation-plan.md`. Why: the summary lives only in the chat.
- [ ] The phase summary is given to the user: what was built, what was skipped and why, changes to the brief, manual check results, review results, eval score and cost, suggested extras (with the phase each one went to).
- [ ] The user approves the merge to `main`, in one question with the push when `git remote -v` shows a remote. Then the session merges, and pushes after a yes.

## Stop and ask when

- The brief is wrong in scope, in a decision, or about the spec.
- The spec is wrong, unclear, or contradicts itself.
- The work needs something from another phase's scope.
- An eval run is next and the user has not given the cost cap, or a run would pass it.
- `claude plugin eval` is unavailable.
