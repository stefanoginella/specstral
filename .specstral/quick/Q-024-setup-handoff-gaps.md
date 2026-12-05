---
id: Q-024
title: setup and handoff gaps
type: feature
rigor: lean
status: building
spec_hash: 8ad88735d28e6749464d4a17ae9006ecc247be9d40a3fb9222b8eee968587d82
ac_test_commits:
  - fa0e1040658f3718deccc4f1b3321b0f6cfa0da3 8ad88735d28e
---

## Spec

Setup and handoff each miss a case. On a setup rerun with settings text, "Choose each value" asks every missing `config.yaml` value in one ask-tool call, which holds at most 4 questions, so 5 or more missing values (no `default_rigor` and no `agents` block) have no rule (B-066). `/specstral:handoff` in a git repo whose `.gitignore` does not cover `.specstral/.local/`, as outside a Specstral project, writes a handoff file that git would track, and its focus argument sets only where the new session starts, not what the file holds (B-061). Setup asks the values in calls of at most 4 questions, handoff adds the ignore entry before it writes the file, and the focus scopes the file. Outside a git work tree, handoff writes no `.gitignore`. Source: B-066, B-061

### Acceptance criteria

- AC-01: Setup asks the missing values in 2 or more ask-tool calls of at most 4 questions each, when 5 or more `config.yaml` values are missing and the user picks "Choose each value".
- AC-02: `/specstral:handoff` adds `.specstral/.local/` to the root `.gitignore`, then writes the handoff file, when no `.gitignore` file of the git repo ignores `.specstral/.local/`.
- AC-03: The handoff file holds only the chat-only state that the focused work needs, when `/specstral:handoff` gets a focus argument.

## Route

quick

## Checklist

- [x] AC-01: setup asks 5 or more missing values in ask-tool calls of at most 4 questions
- [x] AC-02: handoff adds the `.specstral/.local/` entry to `.gitignore` before it writes the file
- [x] AC-03: a focus scopes what the handoff file holds
- [ ] review
- [ ] verify

## AC tests

- fa0e104: node --test test/setup-handoff-gaps.test.ts → 7 failing: no 4-question cap per ask-tool call in "Choose each value"; no handoff `.gitignore` entry rule, and "No tracked file changed" still forbids it; no focus scope of the file or summary line for left-out items

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | agent instructions | plugin/skills/handoff/SKILL.md:20 | prompt-contradiction: with a focus, the wait rule writes a running agent's result of other work into the file, and the focus rule leaves it out | fixed in d245110 |
| F-02 | Medium | medium | no | agent instructions | plugin/skills/handoff/SKILL.md:25 | prompt-ambiguity: a global excludes file named `~/.gitignore` passes the "a `.gitignore` file as its source" test, so no entry is added | fixed in 577d771 |
| F-03 | Medium | medium | no | correctness | plugin/skills/handoff/SKILL.md:25 | edge-path: "the root `.gitignore`" read as the git top level, in a subfolder project, gives an entry that ignores nothing | fixed in 577d771 |
| F-04 | Low | low | no | agent instructions | plugin/skills/handoff/SKILL.md:25 | prompt-ambiguity: "root" can mean the repo or the project root (same fix as F-03) | fixed in 577d771 |
| F-05 | Low | low | no | agent instructions | plugin/skills/handoff/SKILL.md:25 | prompt-ambiguity: a matching `!` pattern names a `.gitignore` source, so the folder counts as ignored | fixed in 577d771 |
| F-06 | Low | low | no | agent instructions | plugin/skills/handoff/SKILL.md:25 | prompt-ambiguity: no own-line rule, so an append joins the entry to a last line without a newline | fixed in 577d771 |
| F-07 | Medium | medium | no | test quality | plugin/skills/handoff/SKILL.md:21 | missing-ac-test: AC-03 has text tests only, no eval | rejected: quote not found: test/setup-handoff-gaps.test.ts:400 |
| F-08 | Low | high | no | test quality | evals/handoff-gitignore/case.yaml:94 | shape-only-assertion: `summary-names-gitignore` passes on any `.gitignore` text | rejected: quote not found: evals/handoff-gitignore/case.yaml:94 |
| F-09 | Low | medium | no | test quality | evals/handoff-gitignore/case.yaml:83 | missing-ac-test: the order grader misses a quoted path or `tee -a` write | rejected: quote not found: evals/handoff-gitignore/case.yaml:83 |
| F-10 | Low | low | no | spec/intent | plugin/skills/setup/SKILL.md:38 | prompt-ambiguity: "each batch is one ask-tool call" can fold the "Choose each value" calls back into one | fixed in eec6026 |
| F-11 | Low | high | no | correctness | .specstral/architecture/secrets.md:11 | regression: "`status` and `handoff` write no tracked file" is false after the `.gitignore` entry | open |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The `.gitignore` entry that handoff adds stays uncommitted, and the summary names it. | Handoff runs on any branch, also outside a Specstral project, and a commit there is the user's call; a later setup commit takes the entry. | Handoff commits it alone (`chore: ignore .specstral/.local/`). |
| D-02 | With a focus, the file leaves out the chat-only state of other work, and the summary names each left-out item. | The handoff's goal is that nothing is lost, and a silent drop loses it. | Leave it out silently. |
