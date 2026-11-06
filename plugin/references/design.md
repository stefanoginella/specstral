# Design

The method of design work: `build` and `uat` of a `design` milestone, and the visual check of a unit that changes UI. Read it only for that work. `<plugin root>` is the folder that holds this `references/` folder; `<ID>` is the milestone ID.

## Goal

An approved look that later UI work follows: mockups the user opens and judges, one token file in code that holds the values, and `design.md`, which says what the direction is and where the newest design of each screen is. The readers are the user, who picks a direction and iterates in `uat`, and each later unit that changes UI, which reads `design.md` and uses the token file.

Good looks like: directions that differ in layout, type, and color, each a full answer to the screens and states of the ACs; mockups that open from the file with no server; token names that say the role (`--color-link`, not `--blue-500`). Failure modes to avoid: directions that differ only in color; a generic look (the default system font, one centered card, a purple gradient) that ignores the feel in the spec; a token value copied into `design.md`; a mockup that loads the token file or another project file.

## Build

The inputs: the `Existing design:` and `Sketches:` lines of the spec's `## Scope`, `design.md` when it exists, the token file path in the `## Token file` section of `architecture.md`, and the design-tool MCPs (for example pen.dev or Figma) that this session can reach.

- The design folder is `.specstral/assets/design/<milestone folder name>/` (for example `M-001-look/`); the token file is at the path that `architecture.md` names. Why: one folder per design milestone, and the token file is code.
- The inputs decide the work:
  - First time (no `design.md`, and no `Existing design:` line): 2-3 distinct directions, each in `directions/<slug>/` of the design folder, each with every screen and state that the ACs name. They differ in layout, type, and color, not only in color. The token file holds the values of the recommended direction. Why: one direction from a model tends to be generic.
  - Existing design (an `Existing design:` line): the design is the direction, so no directions. Copy its mockup files into the design folder (a design-tool frame stays a link), and inline the files a copy links (styles, images, fonts), so that it stays self-contained. Write the token file from its values (from its design-tool variables when they exist), with role names; when `design.md` exists, add to the token file and never replace a token. In each copy, put the values in a `:root` block (below) and use the names in the rules, with no visible change. Make only the screens and states that the ACs name and the design lacks, in its style: in the design tool when its MCP is reachable, else as HTML mockups. Why: the user's design is already a chosen direction.
  - Sketches (a `Sketches:` line): copy the files into `sketches/` of the design folder (a design-tool frame stays a link). Each direction follows their layout and makes its own type and color. Why: a sketch gives the layout only.
  - A later design milestone (`design.md` exists): one direction, in the style of `design.md`; it adds to the token file and `design.md`. Why: the look is already approved, and new screens extend it.
  - A design-tool MCP is reachable and there is no existing design: also make each screen of each direction in the design tool, as the high-fidelity design, with the token names as its variables: in the design-tool file that the user named in define, or else in the file that is open in the tool for this project (inside the project folder, and empty or made for this milestone). Never draw in a file that holds other work. Without such a file, state a blocker that asks the user to open one, and continue with the HTML mockups. Some design tools write only to the file that is open in the app, whatever path the call names, and cannot create one: check which file is open before you draw. Some keep the edits in the editor until the user saves: check that the file on disk changed before you commit it, else ask the user to save it (a blocker in `build`). Why: the high-fidelity design is what the visual check of a later UI unit compares.
- Mockups: self-contained HTML, one file per screen or state, named by it (`list.html`, `empty.html`), with invented, realistic content. Each `<style>` starts with one `:root` block of CSS custom properties: the token names and values, in the order of the token file; the rules use the names wherever a token holds the value. A mockup links, imports, and fetches no other file. Why: a mockup is a record of its milestone; one that loaded the token file would change after it, and the `:root` block lets a reader compare it with the token file at a glance.
- The token file: in the stack's format (CSS custom properties by default), only the tokens that the mockups use, one role name each. At the end of `build`, the `:root` block of each mockup of the recommended (or only) direction equals the token file; the other directions use the same names with their own values. Why: the token file is the one source of the values.
- `design.md` from `<plugin root>/templates/design.md`. `## Tokens` names the token file and the role of each token, with no value: no color, size, or font value. `## Directions` (first time only) lists each direction folder with its idea and trade-off, the recommended one first. `## Screens` points to the newest design of each screen: the recommended direction's mockup, and the design-tool file or URL with the frame when one exists. Why: copied values drift from the token file.
- Commits: the mockups, the token file, and `design.md`, with the trailer `Refs: <ID>`. Why: the history traces the design to its milestone.
- Verify (build-rules step 8): read each mockup, and compare its `:root` block with the token file. Render each HTML mockup in a headless browser, at a phone width and a desktop width, and look at each screenshot: a broken layout, a horizontal scroll, text over text, low contrast, a missing state. Fix what you find. Browser, the first that works: a browser MCP of the session, the project's Playwright, then a Chrome, Chromium, or Edge binary (`"<binary>" --headless --window-size=<w>,<h> --screenshot=<png> file://<mockup>`; this flag does not go below a width of 500, so a phone width needs device emulation through the DevTools protocol or Playwright). Never install a browser. Screenshots go in `.specstral/.local/tmp/`. No browser: the `verify` item records `render check skipped: <reason>`. Why: a mockup that looks broken costs a `uat` round, and code review does not see it.

## UAT

Design feedback is applied in the session, with no gate 3 and no test (the `uat` skill).

- The pick (first time): a `D-##` row in the report's `## Decisions`: the chosen direction, why, and the other directions as the rejected alternative. Then the token file takes the values of the chosen direction; its mockups move from `directions/<slug>/` to the design folder (`git mv`); the other directions are deleted (`git rm -r`; git keeps them), and so are their frames in the design tool; in `design.md`, `## Direction` describes the chosen one, `## Directions` is removed, and `## Screens` points to the moved mockups. Why: one direction is the approved look, and leftover directions mislead later units.
- A token change: the token file first, then the `:root` block of each mockup of this milestone, then the design-tool variables. Never a mockup of an older milestone: it is a record. Before the pick, a change to one direction changes only its mockups (and the token file when it is the recommended one). Why: the token file is the one source of the values.
- A screen change: the mockup of that screen, and its design-tool frame when one exists. Why: the two designs of a screen must agree.
- After each round of feedback: the render check of `## Build` on the changed mockups. Why: a fix can break the layout.

## Visual check

For a unit that changes UI (`build-rules.md` step 8), not for a `design` milestone.

- Which screens: each screen the unit changes that has a high-fidelity design of the current initiative: a design-tool frame on its `design.md` `## Screens` line from a design milestone of this initiative, or a frame on an `Existing design:` line of this unit's spec. HTML mockups are a guide, never compared. An older design is a record: the code is the truth, so a later change is not a deviation. Why: only an approved design of this initiative says what the screen must look like now.
- Compare each screen: export its frame as an image through the design-tool MCP; render the built screen in a headless browser (the browser order of `## Build`) at the frame's width and height, with the frame's data (the same texts, the same number of items, the same state), running the app only with a temporary home and data folder; then look at both images and list each deviation in layout, spacing, type, and color, and each missing or extra element. Fix each deviation in the code with the token names, never a raw value (`strict`: one `implementer` gets the deviation list and the images), then render and compare again; at most 2 rounds.
  Images go in `.specstral/.local/tmp/`. Why: a build drifts from the approved design, and a reviewer that reads code does not see it.
- A deviation still open after round 2 is a finding (severity Medium, confidence high, lens `visual check`, the screen as the location, `design-deviation: <text>`) with the result `blocker`, and a `- F-##:` line in `## Blockers`. Why: the user decides between the design and the build.
- The `verify` item records the result: `visual check: <screens compared>` or `visual check skipped: <reason>` (no frame of this initiative, the design-tool MCP not reachable, or no browser). Why: a skipped check must be visible to the user.
  Design-tool adapter: pen.dev exports a frame with its `execute` tool and `Export(<frame ids>, "png", <dir>)`; Figma with its image export tool.

## Done when

`build`:

- First time: 2-3 folders in `directions/`, each with a mockup of every screen and state that the ACs name. Existing design: the copies in the design folder, and no `directions/` folder.
- The token file exists at the path in `architecture.md`, and the `:root` block of each mockup of the recommended (or only) direction equals it.
- `design.md` names the token file, holds no token value, and lists each screen in `## Screens`.
- The render check ran, or the `verify` item records why it was skipped.

`uat`:

- After a pick: no `directions/` folder, no `## Directions` section in `design.md`, and a `D-##` row for the pick.
- The `:root` block of each mockup of this milestone equals the token file, and the design-tool variables follow it.

Visual check:

- Each screen with a high-fidelity design of the current initiative was compared, and its deviations fixed or stated as a blocker; or the `verify` item records `visual check skipped: <reason>`.
