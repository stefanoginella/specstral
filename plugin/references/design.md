# Design

The method of design work: `define`, `build`, and `uat` of a `design` milestone. Read it only for that work. `<plugin root>` is the folder that holds this `references/` folder; `<ID>` is the milestone ID; the design folder is `.specstral/assets/design/<milestone folder name>/` (for example `M-001-look/`).

## Goal

An approved look that later UI work follows: a direction that the user picked from distinct drafts, mockups the user opens and judges, one token file in code that holds the values, and `design.md`, which says what the direction is and where the newest design of each screen is. The readers are the user, who picks a direction in `define` and iterates in `uat`, and each later unit that changes UI, which reads `design.md` and uses the token file.

Good looks like: directions that start from the subject's world and differ in personality; every pin in every direction and every screen; mockups that open from the file with no server; token names that say the role (`--color-link`, not `--blue-500`). Failure modes to avoid: directions that differ only in color; a generic look (`## Against generic looks`) that ignores the brief; a question that asks the user for a value; a default that overrides a pin; a token value copied into `design.md`; a mockup that loads the token file or another project file.

## Against generic looks

A model's first look is the average look. These rules apply to each direction of `define` and each screen of `build`. Each refuse item is a default: the brief, a pin, or the user's feedback overrides it. Why: the user is the director, and a rule of the method must not fight the brief.

- Refuse list, the common tells of a generated design:
  - a cream or beige page with a serif heading and a terracotta, rust, or clay accent;
  - a near-black page with one neon accent;
  - a purple or blue gradient behind the title;
  - a grid of same-size rounded cards, each with the same soft shadow;
  - a small upper-case label with wide letter spacing above each heading;
  - one centered card on an empty page, in the system font;
  - a heading font picked because it is popular, not because it fits the subject (for example Inter, Space Grotesk, or Playfair Display);
  - decoration with no job: emoji in headings, a generic icon next to each item, a blob or noise background.
- Plan, test, then draw. For each direction, write its plan in the tile first: 4-6 named colors with their roles, the type roles (headings, body, and data or code when the screens show them), the layout idea, and the one bold element that makes the direction easy to remember. Then test the plan: would a similar brief for another product give the same plan? Does it use a refuse item that the brief did not ask for? When yes, change the plan before any screen. Why: a plan costs little to change, and a drawn screen anchors the session.
- Start from the subject's world: its audience, the things it handles, and the look of its field (for a reading list: a library card index, a newspaper column, a terminal). Start each direction from a different source. Directions differ in personality: density, type, layout, and motion, not only in color. Why: two palettes on one layout are one direction.
- Quality floor, in each direction, each mockup, and the token file: a visible focus state on each control, with a themed focus ring; a themed text selection color; motion that stops under `prefers-reduced-motion`; a contrast of at least 4.5:1 for body text and 3:1 for large text; no horizontal scroll at a phone width; tabular numbers where numbers align in columns; light and dark values when the concern scan asked for them. Why: these are the defects a user sees first, and a review of code misses them.
- Real copy: invented but realistic content from the user's domain, never placeholder text ("Lorem ipsum", "Item 1"); one name for each action through the whole flow; each error and empty state says what to do next. `design.md` `## Voice` records these rules. Why: placeholder text hides layout problems, and the words are part of the look.
- At the pick, tell the user to judge the direction (the feel, the density, the type, the layout idea), not the details (one color, one space): details change in `build` and `uat`. Why: a pick on details rejects a good direction for a small fix.

## Define

The design part of the `define` interview (`<plugin root>/references/interview.md`). The draft is the milestone `spec.md`; the directions are drafts in `directions/` of the design folder.

- Ask for the brief, never for values: the users and their tasks, the screens and their states, the feel, and references that the user likes. Good: "When you scan the list at night, should it feel dense like an index, or calm with room around each link?" Bad: "Which background color and font size?" A value that the user gives on their own is a pin (below). Why: the user judges a brief better than a value, and a value question gives the design work back to the user.
- The concern scan: ask each of these that the spec and the project files do not answer: motion, dark mode, density, platforms and widths, voice, images and icons, i18n, accessibility. Record each answer that shapes the design as a `## Scope` line (for example `- Dark mode: light and dark, by the system setting.`), and each concern that the milestone leaves out in `## Out of scope`. Why: a concern found in `uat` costs a change of every screen.
- Inputs: ask for an existing design (mockup files, or design-tool frames) and for sketches or wireframes, and which kind each input is: the final look, or only the layout. Record the paths where the user gave the files; do not move or copy them, because `build` copies them into the design folder. Why: an existing design is the direction, and a sketch gives the layout only.
- Pins: record each value or effect that the user gives (a font, a color, an effect, an easing curve, a reference link) as a sub-item of `- Design pins:` when the user gives it. Every direction uses each pin; the directions differ only on free choices. No default and no refuse item overrides a pin. Why: the brief wins, and a pin that is not written down is lost at the next step.
- Directions, the first time only (no `design.md`, and no `Existing design:` line): 2-3 distinct directions, each in `directions/<slug>/` of the design folder, with a slug that names its idea (`card-index`, not `a`). Each holds `tile.html` and 1-3 key screens: the screens of the ACs that show the direction best, not every state. The tile shows the plan of `## Against generic looks` (the named colors, the type roles with sample text, the layout idea, the bold element), a component sample (a link, a button, and a list row, each with its focus state), and a motion sample (a hover or an entry, with its duration and easing named). Tiles and key screens follow the mockup rules of `## Build`. With sketches, each direction follows their layout. HTML only: no design-tool frames in `define`. The drafts stay uncommitted. Why: the user picks the look before `build` designs every screen, and rejected drafts never reach the history.
- Before the pick: check that each direction uses every pin, and run the render check of `## Build` on each tile and key screen. Fix what you find. Why: a broken draft or a dropped pin wastes the user's pick.
- The pick: one question after the directions exist. For each direction: its folder, its idea, and its trade-off, the recommended one first. Tell the user to open the tiles and the key screens, to judge the direction and not the details, and that "none fits" with a steer (for example safer, bolder, or A's type with B's layout) starts a new round. A new round: 1-3 new directions in new folders, by the steer, then the pick again; the earlier rounds stay until the pick, so the user can mix them. Why: the user steers the look until one fits.
- The pick is a `D-##` row in `## Decisions`: the picked direction by its name and idea, why, and the other directions as the rejected alternative. Name the direction, not its draft path: the files move. Gate 1 shows the row. Why: the look is part of the approved WHAT.
- After the yes at gate 1 and the approval: move the files of the picked direction from `directions/<slug>/` to the design folder root, delete the `directions/` folder, then commit. The define commit holds only the pick. Without a yes, the drafts stay for the next `define`. Why: one commit holds the approved pick, and the `D-##` row describes the rejected ones.
- A re-define after an approval: a `tile.html` in the design folder root is the approved pick; keep it, and draw new directions only when the user asks for them. Why: the user already picked the look.
- A rerun: read the drafts first. A direction folder that exists is drawn: show it again, and do not draw it again. Continue from the first open step. Why: the user may already have looked at the drafts.
- An existing design, or a later design milestone (`design.md` exists): no directions. The interview asks the brief, the concern scan, and the pins for the new screens; `build` designs them in the existing style. Why: the look is already chosen.

## Build

The inputs: the pick in the design folder root (its `tile.html` and key screens, from `define`); the `- Design pins:`, `Existing design:`, and `Sketches:` lines and the concern scan answers of the spec's `## Scope`; `design.md` when it exists; the token file path in the `## Token file` section of `architecture.md`; and the design-tool MCPs (for example pen.dev or Figma) that this session can reach.

- The token file is at the path that `architecture.md` names. Why: the token file is code.
- The inputs decide the work:
  - First time (no `design.md`, and no `Existing design:` line): the full design of the pick. Keep the plan of its tile, finish its key screens, and add a high-fidelity mockup of each other screen and state that the ACs name, in the design folder root. Make no other direction. Why: the user picked this direction at gate 1, and `build` designs every screen only once.
  - First time, and no `tile.html` in the design folder root: before `specstral set <ID> building`, stop with no state change, and tell the user to re-run `/specstral:define <ID>` to pick a direction. Why: the milestone was defined before `define` made directions, or the pick was lost, and the look is the user's choice.
  - Existing design (an `Existing design:` line): the design is the direction, so no directions. Copy its mockup files into the design folder (a design-tool frame stays a link), and inline the files a copy links (styles, images, fonts), so that it stays self-contained. Write the token file from its values (from its design-tool variables when they exist), with role names; when `design.md` exists, add to the token file and never replace a token. In each copy, put the values in a `:root` block (below) and use the names in the rules, with no visible change. Make only the screens and states that the ACs name and the design lacks, in its style: in the design tool when its MCP is reachable, else as HTML mockups. Why: the user's design is already a chosen direction.
  - Sketches (a `Sketches:` line): copy the files into `sketches/` of the design folder (a design-tool frame stays a link). Each new screen follows their layout. Why: a sketch gives the layout only.
  - A later design milestone (`design.md` exists): one direction, in the style of `design.md`; it adds to the token file and `design.md`. Why: the look is already approved, and new screens extend it.
  - A design-tool MCP is reachable and there is no existing design: also make each screen in the design tool, as the high-fidelity design, with the token names as its variables: in the design-tool file that the user named in define, or else in the file that is open in the tool for this project (inside the project folder, and empty or made for this milestone). Never draw in a file that holds other work. Without such a file, state a blocker that asks the user to open one, and continue with the HTML mockups. Some design tools write only to the file that is open in the app, whatever path the call names, and cannot create one: check which file is open before you draw. Some keep the edits in the editor until the user saves: check that the file on disk changed before you commit it, else ask the user to save it (a blocker in `build`). Why: the high-fidelity design is what the visual check of a later UI unit compares.
- Pins: each screen and the token file use every pin. Why: the brief wins (`## Against generic looks`).
- Mockups: self-contained HTML, one file per screen or state, named by it (`list.html`, `empty.html`), with the quality floor and the real copy of `## Against generic looks`. Each `<style>` starts with one `:root` block of CSS custom properties: the token names and values, in the order of the token file; the rules use the names wherever a token holds the value. A custom animation is shown in the mockup that uses it. A mockup links, imports, and fetches no other file. Why: a mockup is a record of its milestone; one that loaded the token file would change after it, and the `:root` block lets a reader compare it with the token file at a glance.
- The token file: in the stack's format (CSS custom properties by default), only the tokens that the mockups use, one role name each. Motion tokens (durations, easing curves) for each animation. Light and dark values when the concern scan asked for them (CSS: the dark values in a `prefers-color-scheme: dark` block, with the same names). At the end of `build`, the `:root` block (and the dark block) of each mockup of this milestone equals the token file. Why: the token file is the one source of the values.
- `design.md` from `<plugin root>/templates/design.md`. `## Direction` describes the picked look and names its tile. `## Voice` holds the copy rules; `## Motion` names each motion token and each custom animation (what moves, when, and why). `## Tokens` names the token file and the role of each token. `## Screens` points to the newest design of each screen: its mockup, and the design-tool file or URL with the frame when one exists. No section holds a value: no color, size, font, or duration. Why: copied values drift from the token file.
- Commits: the mockups, the token file, `design.md`, and the design-tool file, with the trailer `Refs: <ID>`. Why: the history traces the design to its milestone, and the manual-change check of `## UAT` starts from the last such commit.
- Verify (build-rules step 8): read each mockup, compare its `:root` block with the token file, and check each pin. Render each HTML mockup in a headless browser (the browser order of `<plugin root>/references/visual-check.md`), at a phone width and a desktop width, and look at each screenshot: a broken layout, a horizontal scroll, text over text, low contrast, a missing state. Fix what you find. No browser: the `verify` item records `render check skipped: <reason>`. The render check sees still images, so the user judges motion in `uat`. Why: a mockup that looks broken costs a `uat` round, and code review does not see it.

## UAT

Design feedback is applied in the session, with no gate 3 and no test (the `uat` skill). There is no pick in `uat`: `define` made it.

- The manual-change check, at the start of each `uat` round, and first when `build` resumes: find the last commit of the milestone (`git log -1 --grep 'Refs: <ID>'`). Compare the design folder and the token file with it (`git diff <commit> -- <design folder> <token file>`, which also shows uncommitted edits and the user's own commits). For a design-tool file outside the repo, compare its variables with the token file, and its frames only when the file changed after that commit. A change that the session did not make is design feedback: sync it to the other places, by the rules below. When two places changed one token or screen to different values since that commit, ask the user which one wins. On a `build` resume, an uncommitted change can be the earlier session's own work: ask the user before you treat it as theirs. Record each synced change: in `uat`, a `- design: manual change <what> → synced in <commit>` line in `## UAT log`; on a `build` resume, the commit body and the summary. After the milestone is `done`, no check: the code is the truth. Why: the user can edit the design by hand, and the 3 places must agree.
- A token change: the token file first, then the `:root` block of each mockup of this milestone, then the design-tool variables. Never a mockup of an older milestone: it is a record. Why: the token file is the one source of the values.
- A screen change: the mockup of that screen, and its design-tool frame when one exists. Why: the two designs of a screen must agree.
- A new pin (a value or effect that the user gives in `uat`): apply it to the token file, the mockups, and the design-tool file, and record it in `design.md` (in `## Direction`, `## Voice`, `## Motion`, or `## Do and don't`) and in a `- design: pin <pin> → <commit>` line in `## UAT log`. `spec.md` does not change. Why: the approved spec is frozen, and a pin binds the later UI work.
- After each round of feedback: the render check of `## Build` on the changed mockups. Why: a fix can break the layout.

## Done when

`define`:

- The interview asked the brief and the concern scan, and no question asked for a value. Each pin is a sub-item of `- Design pins:`.
- First time: before gate 1, 2-3 direction folders, each with `tile.html` and 1-3 key screens that use every pin; the render check ran on each, or the pick question said why not; the pick was asked, and it is a `D-##` row.
- After the yes: the picked files in the design folder root, no `directions/` folder, and one commit.

`build`:

- First time: a mockup of every screen and state that the ACs name in the design folder root, in the picked direction, and no `directions/` folder; or, with no pick, no state change and the summary that asks for a re-define. Existing design: the copies in the design folder.
- The token file exists at the path in `architecture.md`, with a motion token for each animation (and light and dark values when the concern scan asked for them); the `:root` block of each mockup of this milestone equals it.
- Each pin is in the token file or the mockups.
- `design.md` names the token file and the tile, has `## Voice` (and `## Motion` when the design moves), holds no token value, and lists each screen in `## Screens`.
- The render check ran, or the `verify` item records why it was skipped.

`uat`:

- The manual-change check ran at the start of each round; each manual change is synced, or its conflict was asked.
- The `:root` block of each mockup of this milestone equals the token file, and the design-tool variables follow it.
- Each new pin is in `design.md` and in a `## UAT log` line.
