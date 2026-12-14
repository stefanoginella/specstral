---
id: Q-034
title: tool class names
type: feature
rigor: lean
status: building
spec_hash: b15985966da1c566b930652a6337e4d50d9343d40525d55f614d455280c44c95
ac_test_commits:
  - 171f9e8154e19b37f5262d26c097d0f99f3ec854 b15985966da1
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
- [ ] review
- [ ] verify

## AC tests

- 171f9e8: node --test test/tool-class-names.test.ts → 4 failing: 7 pen.dev, Figma, or call lines in `design.md`, `visual-check.md`, and `milestone-types.md` (AC-01); the open-file guard and the save check name pen.dev (AC-02); no tool-class rule in `prompt-rules.md` (AC-03); 2 green guards (the browser fallbacks, the frame export)

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | medium | no | correctness | plugin/references/visual-check.md:18 | edge-path: the open-file guard assumes each design-tool MCP has a call that reports the open file; with none, the check is skipped with no matching reason, or the calls go on unguarded | fixing in fix round 1, by the F-04 bug class |
| F-02 | Medium | medium | yes | agent instructions | plugin/references/visual-check.md:18 | prompt-ambiguity: the guard reads as one for every design-tool MCP, also one whose calls name their file, now that the `get_app_state` example that showed its scope is gone | fixing in fix round 1, by the F-04 bug class |
| F-03 | Low | low | no | agent instructions | .specstral/architecture/prompt-rules.md:22 | prompt-contradiction: the adapter note of the line above allows tool names, the new rule bans an MCP's calls, and neither says which one holds for an MCP | fixed by the session in fix round 1 |
| F-04 | Low | low | no | agent instructions | plugin/references/design.md:67 | prompt-ambiguity: without `(pen.dev does)`, the save check holds for every design tool, also one whose file is not on disk, which leaves its item open behind a save question that the user cannot answer | fixing in fix round 1 |
