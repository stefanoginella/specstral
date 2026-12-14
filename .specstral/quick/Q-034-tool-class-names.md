---
id: Q-034
title: tool class names
type: feature
rigor: lean
status: released
spec_hash: b15985966da1c566b930652a6337e4d50d9343d40525d55f614d455280c44c95
ac_test_commits:
  - 171f9e8154e19b37f5262d26c097d0f99f3ec854 b15985966da1
changelog:
  - "Changed: the design steps name a design tool by its class (\"a design-tool MCP\"), never by product, and work with any design-tool MCP; one that cannot report its open file is skipped with its own reason, with no open-file question."
---

## Spec

The design prompts and their spec name outside design tools by product: pen.dev and Figma as examples in `architecture/milestone-types.md` and `plugin/references/design.md`, the `(pen.dev does)` notes and the `get_app_state` call in `plugin/references/visual-check.md` and `design.md`, and the `Design-tool adapter:` line of `visual-check.md`. A product name ties the text to tools that change or vanish, and steers a session toward them when another design-tool MCP is reachable. Name an outside tool only by its class ("a design-tool MCP", "a browser MCP"), as a rule of the prompt rules, and keep the open-file guard, the frame export, and the save check in class words. The browser order of `visual-check.md` keeps its local fallbacks (Playwright, a Chrome, Chromium, or Edge binary): they are commands the session runs, not MCPs. Takes B-235.

### Acceptance criteria

- AC-01: No plugin skill, agent, reference, or template, and no file of `.specstral/architecture/`, names a design-tool product (pen.dev, Figma) or one of its calls, when a reader searches them.
- AC-02: `visual-check.md` still has the session read which file is open before each other design-tool call and export a frame as an image through the design-tool MCP, and `design.md` still has it check that the file on disk changed after a draw, in class words, when a reader reads them.
- AC-03: `architecture/prompt-rules.md` says that an outside tool reached through an MCP is named only by its class, with no product name, and why, when a reader reads it.

## Route

quick

## Checklist

- [x] AC-01: no plugin prompt or spec file names pen.dev, Figma, or their calls
- [x] AC-02: the open-file guard, the frame export, and the save check stay, in class words
- [x] AC-03: `prompt-rules.md` names an outside MCP tool only by its class, with its why
- [x] review: lean, `combined` and `agent instructions` (no sensitive path; no user-visible behavior or user doc, so no `documentation quality`); 4 findings (F-01 to F-04), fix round 1 (52f59ff by the session, 2e9daf5); re-review 1 closed F-02 to F-04, left F-01 open, and found F-05 (the fix implementer's lead) and F-06; fix round 2 (885da17); re-review 2 closed F-01, F-05, F-06 by its reading of the fixed text, with no new finding
- [x] verify (at 885da17): `npm run check` exit 0, 1006 pass; typecheck, bundle (no `src/` change), both `claude plugin validate --strict` runs, prompt lint 0 errors (4 old cap warnings: define, review, setup, triage), check-evals 221 cases, `specstral check Q-034` 0 errors. Evals $8.52 of the $12 cap, 1 run each, the 5 smoke cases that the change reaches: `build-design`, `build-design-existing`, `define-design-references-none`, `uat-design` 1.00; `define-design` 0.96, a grader false fail: the run drew 3 directions through a script, which `two-directions-drawn` misses (B-247). Manual check skipped: the changed steps run only with a design-tool MCP, which a `claude -p` sample run does not reach; the reached design cases ran `define`, `build`, and `uat`. Visual check: no UI change

## AC tests

- 171f9e8: node --test test/tool-class-names.test.ts → 4 failing: 7 pen.dev, Figma, or call lines in `design.md`, `visual-check.md`, and `milestone-types.md` (AC-01); the open-file guard and the save check name pen.dev (AC-02); no tool-class rule in `prompt-rules.md` (AC-03); 2 green guards (the browser fallbacks, the frame export)

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | medium | no | correctness | plugin/references/visual-check.md:18 | edge-path: the open-file guard assumes each design-tool MCP has a call that reports the open file; with none, the check is skipped with no matching reason, or the calls go on unguarded | fixed in 885da17 |
| F-02 | Medium | medium | yes | agent instructions | plugin/references/visual-check.md:18 | prompt-ambiguity: the guard reads as one for every design-tool MCP, also one whose calls name their file, now that the `get_app_state` example that showed its scope is gone | fixed in 2e9daf5, by the F-04 bug class (re-review 1: closed) |
| F-03 | Low | low | no | agent instructions | .specstral/architecture/prompt-rules.md:22 | prompt-contradiction: the adapter note of the line above allows tool names, the new rule bans an MCP's calls, and neither says which one holds for an MCP | fixed in 52f59ff |
| F-04 | Low | low | no | agent instructions | plugin/references/design.md:67 | prompt-ambiguity: without `(pen.dev does)`, the save check holds for every design tool, also one whose file is not on disk, which leaves its item open behind a save question that the user cannot answer | fixed in 2e9daf5 |
| F-05 | Medium | high | no | correctness | plugin/references/visual-check.md:19 | edge-path: with a design-tool MCP that cannot report the open file, `uat` asks the user to open the file and then reads the open file again, which it cannot, so the step has no exit (fix-implementer lead, re-review 1) | fixed in 885da17 |
| F-06 | Medium | medium | no | correctness | plugin/references/visual-check.md:18 | regression: "A tool whose calls name their file needs no read" also fits the tools of line 15, whose calls name a path that they ignore, so a session can skip the guard | fixed in 885da17 |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | F-06 is fixed in fix round 2, with F-05. | judgment: the F-05 fix rewrites the same lines, and the regression came from this quick's own fix round 1. | Rejected, as `lean` triage does for a Medium without confidence high. |

## Learnings

- A product example also marks the scope of a step: with `(pen.dev does)` and `get_app_state` gone, the open-file guard and the save check read as rules for every design tool, so a class-word rewrite names the trait that the step needs (F-02, F-04, F-05).
