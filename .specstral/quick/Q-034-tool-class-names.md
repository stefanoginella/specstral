---
id: Q-034
title: tool class names
type: feature
rigor: lean
status: defined
spec_hash: b15985966da1c566b930652a6337e4d50d9343d40525d55f614d455280c44c95
---

## Spec

The design prompts and their spec name outside design tools by product: pen.dev and Figma as examples in `architecture/milestone-types.md` and `plugin/references/design.md`, the `(pen.dev does)` notes and the `get_app_state` call in `plugin/references/visual-check.md` and `design.md`, and the `Design-tool adapter:` line of `visual-check.md`. A product name ties the text to tools that change or vanish, and steers a session toward them when another design-tool MCP is reachable. Name an outside tool only by its class ("a design-tool MCP", "a browser MCP"), as a rule of the prompt rules, and keep the open-file guard, the frame export, and the save check in class words. The browser order of `visual-check.md` keeps its local fallbacks (Playwright, a Chrome, Chromium, or Edge binary): they are commands the session runs, not MCPs. Takes B-235.

### Acceptance criteria

- AC-01: No plugin skill, agent, reference, or template, and no file of `.specstral/architecture/`, names a design-tool product (pen.dev, Figma) or one of its calls, when a reader searches them.
- AC-02: `visual-check.md` still has the session read which file is open before each other design-tool call and export a frame as an image through the design-tool MCP, and `design.md` still has it check that the file on disk changed after a draw, in class words, when a reader reads them.
- AC-03: `architecture/prompt-rules.md` says that an outside tool reached through an MCP is named only by its class, with no product name, and why, when a reader reads it.

## Route

quick
