---
name: define
description: Define one milestone (goal, scope, acceptance criteria) and get the user's approval. Usage: /specstral:define M-### [focus]
disable-model-invocation: true
---

# Define

## Goal

The approved WHAT of one milestone: a `spec.md` (and for a `strict` milestone, a `plan.md` with the HOW) that `build` turns into tests and code without asking again. The readers are the user, who approves it at gate 1, and the `build` session, which proves each acceptance criterion: by tests written before any code (`feature`), or by the check that the AC names. After the milestone is done, the spec is the record of what was approved.

Good looks like: acceptance criteria that a test can check from outside, with the edge cases that matter for this user; a scope with clear edges; no open question left for `build`. Failure modes to avoid: ACs with implementation words ("the store uses a Map"); ACs that restate the goal; an approval the user did not give.

## Read first

- `${CLAUDE_PLUGIN_ROOT}/references/start.md`, and run it with the milestone ID, or by its no-ID rule without one.
- `${CLAUDE_PLUGIN_ROOT}/references/interview.md`
- `${CLAUDE_PLUGIN_ROOT}/references/close.md`
- `${CLAUDE_PLUGIN_ROOT}/references/roadmap-match.md`
- `${CLAUDE_PLUGIN_ROOT}/references/agents.md`, before the first spawn.
- The milestone row in `## Milestones` of the initiative `plan.md` (or the milestone `spec.md`, when the folder exists), the `## Summary` of that `plan.md`, `constitution.md`, `architecture.md` (only the area files that this milestone touches), `testing.md`, and `glossary.md` and `.specstral/design.md` when they exist.
- `design`: the design method, `${CLAUDE_PLUGIN_ROOT}/references/design.md`.
- `strict`: `${CLAUDE_PLUGIN_ROOT}/templates/milestone-plan.md` and `${CLAUDE_PLUGIN_ROOT}/references/test-quality.md`, before you write `plan.md`.

## Invariants

- A milestone that is only a full row: run `specstral new M-###` first, before any other write. The CLI creates the folder and a `planned` `spec.md` from the row (title, type, rigor, goal, scope sketch, and its open questions from the initiative `plan.md`), and turns the row into its index row. Never create the folder or write the index row yourself, except as a `specstral` message names. Why: a milestone fact lives in one place, and the CLI moves it in one step.
- Interview by `interview.md`, for what `spec.md` and the project files cannot show: behavior at the edges, error cases, limits, and what the user checks by hand. Start with the questions in `## Open questions` (each ends decided, or out of scope with the later milestone that takes it) and the due rows of `roadmap-match.md`. The draft is `spec.md`. The depth follows the `rigor:` line: `lean`, a small tree (usually 2-4 batches); `strict`, a deeper one (failure modes, data at its limits, the risks of `testing.md`, the sensitive paths it touches), with prior art. Why: each question costs the user's attention, a missing edge case comes back as an amendment, the approval refuses an open question, and `strict` work is where a defect costs most.
- Major HOW choice: a new runtime dependency or external service, a change of the data model or of a stored format, or a new or changed public interface. Why: later work builds on it, and it costs most to undo.
- The interview asks each major HOW choice that has a real alternative and that `architecture.md`, `constitution.md`, and the initiative decisions do not answer, at both rigors: the options with their trade-offs, the recommended one first. The answer is a `D-##` row in `## Decisions`. Smaller choices stay with `build`. Why: a choice in `report.md` after the build is a record, not a decision of the user.
- Write `spec.md`:
  - `## Goal`: one paragraph, what and why: the problem and who it is for.
  - `## Scope` and `## Out of scope`.
  - `## Acceptance criteria`: one line each, `- AC-01: <observable result>, when <condition>.` Observable from outside (UI, API, CLI output, or a file), no implementation words except the check that a non-feature AC names. Given/When/Then only when the setup matters.
    - By type (the `type:` line): `guard`: each AC names the tool check that proves it, for example `Check: npm run lint`; `docs`: each AC names the doc and what a reader finds in it; `spike`: each AC is one question that the research file answers, `- AC-01: The research file answers <question>.`; `design`: each AC names a screen or state that the design shows, `- AC-01: The design shows <screen or state>, when <condition>.`, with widths and states in words (phone width, dark mode), never a value; a value the user gives is a pin. Why: these types have no AC tests, so the AC names its check (`build` reads it), and a value lives in the token file.
    - Size: about 8 at most; a `design` milestone over ~8 ACs splits by surface: propose the split through `/specstral:plan`. The first `feature` milestone of an initiative is a thin end-to-end slice: the main path end to end, plus only the edge cases without which it is not usable, about 5 ACs at most. A variant of one result (with or without an optional argument) is part of its AC, not a new one. Count the ACs before gate 1: above the limit, move the other edge cases to `## Out of scope` with the later milestone that takes them, and show the split at gate 1. Why: a thin slice proves the whole path early, and each AC costs tests, code, and review.
  - An AC that changes the result of an AC of a `done` milestone or a `done` or `released` quick ends with `(supersedes <ID>.AC-##)`, the full ID of the old AC; find it in the old unit's spec. Example: `- AC-02: The export prints "No links", when no link is saved (supersedes M-002.AC-04).` Why: old specs are records, so traceability skips the old AC, and `build` re-tags its tests.
  - `## Decisions`: `D-##` rows, only when there was a real alternative.
  - `## Open questions`: `- <question>`, only while a question is open.
  - Frontmatter: the `type` and `rigor` that `specstral new M-###` wrote (the user can change the rigor at gate 1), and `uat` (below).
  - Fill or remove each section, and remove all template comments.
  Why: `build` and `specstral check` parse these sections.
- `strict`: also write `plan.md` next to `spec.md`, from the template: `## Approach` (the shape of the solution and the reason for each choice a reader could question; for a major HOW choice, a pointer to its `D-##` row, not a copy), `## Tasks` (`- T-01: <task>`, in build order; one task is one implementer run that ends with green checks, except the AC tests of later tasks), and `## Test design` (per AC: the test level, the cases, the edge cases, and the risks it protects, by `test-quality.md`). Remove the template comments. A re-define to `lean` deletes `plan.md`. Why: the test writer and the implementers build from it, and a stale plan misleads them.
- `uat` of a `feature` milestone: `yes` when an AC needs a person, a check that no test, eval case, or session run can prove: for example a subjective look or the design, how text reads on screen, a live session that a person drives, a live service, or credentials. Else `no`, also for what tests prove and for a result in a running environment that the AC tests do not run, which `build` checks with a `testing.md` tool (a CLI, an MCP, a local environment). The other types have a fixed value that `specstral check` names. Why: the user's time goes only to what needs a person; gate 1 shows the value, so the user can still ask for `yes`.
- `design`: the interview and the direction pick of `references/design.md` `## Define`, before gate 1. In `## Scope`: `- References: <app or site>: <what to take>; …` (or `none.`) with directions; a line only for an existing input: `- Existing design: <paths, or design-tool file or URL with frame IDs>`, `- Sketches: <paths or frame links>`, and `- Design pins:`, a sub-item `  - <pin>` per pin. Why: `build` reads these lines to choose the pick, an import, or a layout, and each pin binds every later step.
- A `feature` milestone that changes UI: its ACs use the screen names of the `.specstral/design.md` `## Screens` list. Ask whether the user has a design-tool frame for a screen it changes; record it as an `- Existing design:` scope line. Why: `build` compares those screens with their design.
- Show the user each conflict between the spec and `constitution.md`. Never resolve one silently. Why: the constitution holds the user's non-negotiables.
- Gate 1 is one question: show the goal, the acceptance criteria, the `uat` value (and the session check a `no` rests on), the rigor, and the `D-##` rows, each one whose Why starts with `Recommended, not asked:` marked as not asked; for `strict`, also the `## Approach` of `plan.md` (the shape and each choice with its reason), then the tasks and the test design. Ask whether the user approves the milestone as written. One approval covers `spec.md` and `plan.md`. Run `specstral set M-### defined --approve` only right after the user's yes. When the CLI refuses, fix what its message names; when the fix changes the goal, scope, or ACs that the user saw, ask again. Why: an approval of choices that the user did not see is a blind yes; the approval hash records the user's decision, and nothing else may create it.
- Edit `spec.md` only before the approval. Why: an edit after it breaks the hash, and `build` refuses to start. (`plan.md` is not hashed: `build` keeps it current.)
- Without a yes (changes, "not yet", or no answer), the draft stays uncommitted for the next `define`, and the state does not change. Apply the changes, and ask again. In a re-define, tell the user that the draft no longer matches the approved hash, so `build` refuses until they approve it or run `git restore` on it. Why: one commit records the approved spec.
- A `defined` or `building` milestone can be re-defined: the same flow and a new approval. Why: the user can change the WHAT; a re-approved `building` milestone needs new AC tests in `build`.
- Update `architecture.md`, `testing.md`, and `glossary.md` when the interview shows a new current-state fact. Why: define is one of their writers.
- Never push. Why: `build` pushes the initiative branch when its checks are green.

## Output

`spec.md` for example:

```markdown
---
id: M-001
title: add and list
type: feature
rigor: lean
uat: no
status: defined
spec_hash: <written by the CLI>
---

## Goal

The user saves a link from the terminal and sees it again later. …

## Acceptance criteria

- AC-01: `bookmarks list` prints the URL and title of a saved link, when the user ran `bookmarks add <url> <title>` before.
- AC-02: `bookmarks add` exits with code 1 and prints "invalid URL", when the URL has no scheme.
```

Then one commit after the approval, with the milestone folder, the initiative `plan.md` (its index row), `roadmap.md` (due rows), and for `design` the picked direction files, for example `docs: define add and list` with the trailer `Refs: M-001`.

## Done when

- The milestone folder came from `specstral new M-###`, and its row in the initiative `plan.md` is the index row.
- With the user's yes: `specstral set M-### defined --approve` succeeded, and the close routine is done (one commit with the trailer `Refs: M-###`).
- Without a yes: the state is unchanged, nothing is committed, and the summary says what is still open.
- Each major HOW choice that the interview asked is a `D-##` row, and gate 1 showed the `D-##` rows (and the `## Approach` for `strict`).
- A `strict` milestone has a `plan.md` with at least one `- T-01:` line and a `## Test design` section; a `lean` milestone has no `plan.md`.
- `spec.md` has its `uat` value by the rule above, and at least one `- AC-01:` line.
- A `design` milestone: the `define` Done-when items of `references/design.md`.
- After the gate-1 answer (`close.md` ending), the next command: `/specstral:build M-###` after approval, else `/specstral:define M-###`.

## Stop and ask when

- The milestone is `done`: it is a record. Propose a new milestone through `/specstral:plan`.
- The spec conflicts with `constitution.md`.
- An answer changes the initiative scope: propose `/specstral:plan` to change it.
