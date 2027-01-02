---
name: build
description: Build one defined milestone autonomously: AC tests first, then code, review, and checks, until it is done. Usage: /specstral:build M-### [focus]
disable-model-invocation: true
hooks:
  Stop:
    - hooks:
        - type: command
          command: '"${CLAUDE_PLUGIN_ROOT}/bin/specstral" hook stop'
  PreToolUse:
    - matcher: "Edit|Write|MultiEdit|NotebookEdit"
      hooks:
        - type: command
          command: '"${CLAUDE_PLUGIN_ROOT}/bin/specstral" hook pre-tool-use'
    - matcher: "Bash"
      hooks:
        - type: command
          command: '"${CLAUDE_PLUGIN_ROOT}/bin/specstral" hook guard-client'
          timeout: 5
---

# Build

## Goal

A `defined` milestone turned into its checked work on the initiative branch (tested, reviewed code for a `feature`; tool checks, docs, a research answer, or mockups and a token file for the other types), without the user's attention. The readers are the user, who decides the blockers in `uat` or at release, and later sessions, which read `report.md` and the code. `build-rules.md` holds what good looks like and the failure modes.

## Read first

Now, each in its own call:

- `${CLAUDE_PLUGIN_ROOT}/references/start.md`, and run it with the milestone ID, or by its no-ID rule without one.
- `${CLAUDE_PLUGIN_ROOT}/references/build-rules.md`: the order, the agents by rigor, and the rules of the work. Read it again when it is no longer in your context (after a compaction): it holds the test-first order.
- `${CLAUDE_PLUGIN_ROOT}/references/agents.md`.
- `${CLAUDE_PLUGIN_ROOT}/references/design.md`, only for a `design` milestone.
- The milestone `spec.md`, `plan.md` (`strict`), and `report.md` (on a resume), and `AGENTS.md`.

Not now: open each only at its step. Why: an early read fills your context in every later step.

- The code, `constitution.md`, `testing.md`, `architecture.md` and its area files, `glossary.md`, and the initiative `plan.md`:
  - A `feature`, `guard`, or `docs` milestone in a project with code: do not open them; the explorer reads them. `code-map.md` names the later step of each.
  - Each other milestone (a `design` or `spike`, no code yet, no explorer result twice): before the first brief or change, read `constitution.md`, `testing.md`, `architecture.md` with the area files that it touches, `glossary.md` when it exists, and of the `plan.md` the `## Summary` and `## Decisions`, and explore the code. Why: no map does it for you.
- `${CLAUDE_PLUGIN_ROOT}/references/close.md`: when you stop for the user, or after step 9 of `build-rules.md`.
- `${CLAUDE_PLUGIN_ROOT}/references/test-quality.md`: only when you write tests yourself.
- `${CLAUDE_PLUGIN_ROOT}/references/visual-check.md`: only for a milestone that changes UI, before verify.

## Invariants

- The rigor in the `spec.md` frontmatter decides who does the work (`build-rules.md`). `strict`: the checklist has one item per task of `plan.md`, and the session orchestrates the agents. `lean`: one item per AC, and the session orchestrates the `lean` agents: a test writer (a `feature` milestone), one implementer for the items (over 8 items, one per group of at most 8, by `build-rules.md`), and one per failed check; a `design` or `spike` milestone stays with the session. At both, one `review-lead` runs the review and its fix rounds (`review-lead.md`), except in a `design` milestone. `plan.md` is living: a task the build adds or splits gets the next `T-##`. Why: the user approved the rigor with the spec.
- The record is `report.md`, from `${CLAUDE_PLUGIN_ROOT}/templates/report.md` (write the `id`), next to `spec.md`. Why: one record per milestone.
- Gate 3 (`build-rules.md`): each amendment, also one with no question (`ac-changes.md`), goes in `spec.md` `## Amendments`, after the last `D-##` of the milestone. Run `specstral set M-### defined --approve` only by the steps of `ac-changes.md`. A big change is a re-define: the user re-runs `/specstral:define M-###`. Why: `spec.md` holds the approved WHAT.
- After step 9 of `build-rules.md`, open `close.md` and close: the Output items below, `specstral set M-### done` (only with `uat: no` and the checklist closed), and the close routine; then push the close commit when a remote exists. With `uat: yes`, the next command is `/specstral:uat M-###`. Why: the user accepts the milestone there.
- Open blockers wait for the user: in `uat` with `uat: yes`, else at release. Why: `build` does not decide for the user.
- Workspace mode (a `workspace:` key in `config.yaml`): the code, the tests, their commits, and a draft PR go to the client repo by the workspace rules of `build-workspace.md`, and the client PR title and body hold none of the Specstral text of the Output (no ID, `.specstral/` path, or `Refs:` line); `report.md` gets `## Client commits` and the `## AC tests` map lines. Why: the client repo stays free of Specstral, and the root keeps the trace.

## Output

- `report.md`: a closed `## Checklist`; one `## AC tests` line per AC-test commit; `## Findings`, `## Blockers`, `## Decisions`, and `## Learnings` when they have content; `## Summary` when the file is over 6,000 chars.
- At close, the frontmatter `changelog:` list: one `"<Type>: <one line>"` item per user-visible change, written for the user, not from commit subjects; no list when nothing changed for the user (often a `guard`, a `spike`, or a `design`). Type is one of `Added`, `Changed`, `Deprecated`, `Removed`, `Fixed`, `Security`; a breaking change starts its text with `**Breaking:**`.
- The draft PR body: the `## Summary` of the initiative `plan.md`, then `## Testing` (the checks that ran), `## Risk`, and `## How to revert`.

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

- The `Done when` items of `build-rules.md` and its parts are true.
- The `changelog:` list is written (when a change is user-visible), and the close routine is done. The milestone is `done` with `uat: no`, and stays `building` with `uat: yes`.
- The summary gives the outcome first, then one line per built item, without the record's text again, then the list and the last line of the `close.md` ending.

## Stop and ask when

- `specstral set` refuses because the spec changed after approval: tell the user to re-run `/specstral:define M-###`. Not for an amendment of a stopped run: `ac-changes.md`.
- A gate-3 question (`build-rules.md`).
- The milestone was `done` before (`specstral status` names `/specstral:uat M-###`): change nothing, and show that command.

A re-define changes the scope, so write it as a `- Gate 3:` blocker before you stop. Why: the Stop hook lets the session wait only when a blocker is stated.

Stops to avoid: the ones that `build-rules.md` names.
