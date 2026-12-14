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

- [ ] AC-01: no plugin prompt or spec file names pen.dev, Figma, or their calls
- [ ] AC-02: the open-file guard, the frame export, and the save check stay, in class words
- [x] AC-03: `prompt-rules.md` names an outside MCP tool only by its class, with its why
- [ ] review
- [ ] verify

## AC tests

- 171f9e8: node --test test/tool-class-names.test.ts → 4 failing: 7 pen.dev, Figma, or call lines in `design.md`, `visual-check.md`, and `milestone-types.md` (AC-01); the open-file guard and the save check name pen.dev (AC-02); no tool-class rule in `prompt-rules.md` (AC-03); 2 green guards (the browser fallbacks, the frame export)
