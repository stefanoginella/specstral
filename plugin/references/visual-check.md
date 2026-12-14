# Visual check

The visual check of a unit that changes UI (`build-rules.md` step 8), not of a `design` milestone, and the browser order and the design-tool file rule that `design.md` uses too. `<plugin root>` is the folder that holds this `references/` folder.

## Goal

A built screen that looks like its approved high-fidelity design. The reader is the user, who approved the design and then sees the build in `uat`. Failure modes to avoid: a compare against an HTML mockup or an older design; a fix with a raw value instead of a token name; a skipped check that the `verify` item does not record.

## Browser order

Use the first that works: a browser MCP of the session, the project's Playwright, then a Chrome, Chromium, or Edge binary (`"<binary>" --headless --window-size=<w>,<h> --screenshot=<png> file://<page>`; this flag does not go below a width of 500, so a phone width needs device emulation through the DevTools protocol or Playwright). A page that needs the app to run (a server, a build output that reads data) renders inside the one command of the app-run rule (below): start the app, take the screenshot with Playwright or the browser binary, and stop the app, all in the group. Playwright finds its browsers through the home folder, so read its real browser folder before the group (`PLAYWRIGHT_BROWSERS_PATH`, else the default of the OS: Linux `~/.cache/ms-playwright`, macOS `~/Library/Caches/ms-playwright`, Windows `%LOCALAPPDATA%\ms-playwright`) and add `PLAYWRIGHT_BROWSERS_PATH="<that folder>"` to the `export`. This is the one variable of the group that points into the real home; Playwright only reads it. A browser MCP renders only a page that needs no app run (a static file). Never install a browser. Why: each session reaches a different browser, an install changes the user's machine, and the temporary home ends with its command. Images go in `.specstral/.local/tmp/` (gitignored), and you remove them after the last compare. Why: an image in a tracked path ends up in a commit.

## Design-tool file

Some design tools send each call to the file that is open in the app, whatever path the call names, with no error, and cannot open or create a file. The user can open, close, or switch files in the app at any time. Why: a call to the wrong file changes the user's other designs, or reads the wrong frames, and nothing reports it.

- The target file: the design-tool file of the frame on its `design.md` `## Screens` line or `Existing design:` line; in `build` of a `design` milestone, the file that `design.md` `## Build` picks.
- Before each other design-tool call (a draw, a variable change, a read, an export) to a tool that sends each call to the open file, read which file is open, with the design-tool MCP's call that reports the open file. A tool whose calls name their file needs no read. Why: the user can switch the file between two calls.
- Another file or no file open, or no call of the design-tool MCP that reports the open file: make no call. The visual check records `visual check skipped: <file> not open in <tool>`. `build` of a `design` milestone states the blocker of `design.md` `## Build` that asks the user to open the file. `uat` asks one question, `Open <file> in <tool>, then answer`, waits, and reads the open file again.

## Invariants

- Which screens: each screen the unit changes that has a high-fidelity design of the current initiative: a design-tool frame on its `design.md` `## Screens` line from a design milestone of this initiative, or a frame on an `Existing design:` line of this unit's spec. HTML mockups are a guide, never compared. An older design is a record: the code is the truth, so a later change is not a deviation. Why: only an approved design of this initiative says what the screen must look like now.
- Compare each screen: export its frame as an image through the design-tool MCP, by `## Design-tool file`; render the built screen in a headless browser (the browser order above) at the frame's width and height, with the frame's data (the same texts, the same number of items, the same state), running the app by the app-run rule below and the browser order above; then look at both images and list each deviation in layout, spacing, type, and color, and each missing or extra element. Fix each deviation in the code with the token names, never a raw value (one `implementer` gets the deviation list and the images; the session fixes it itself only in the exceptions of `build-rules.md`: a `design` unit, a `lean` quick of a handful of tool calls), then render and compare again; at most 2 rounds. Why: a build drifts from the approved design, and a reviewer that reads code does not see it.
- App run: run the project only through its test suite, or with a temporary home and data folder, in one command: `t=$(mktemp -d) && trap 'rm -rf "$t"' EXIT && export HOME="$t" XDG_CONFIG_HOME="$t/.config" XDG_DATA_HOME="$t/.local/share" XDG_STATE_HOME="$t/.local/state" XDG_CACHE_HOME="$t/.cache" && test "$HOME" = "$t" && { <command>; <command>; }`. Add the app's data-file variable to the `export`, pointed into `$t`. Put every command of the run in the group: a command after a `;` outside it runs also when the test fails. The trap removes `$t` and keeps the exit code of the run. Never run the app against the user's real home or data. Why: a run against the real home can change or delete real data, an unset or overwritten variable falls back to it, and the test stops the run.
- A deviation still open after round 2 is a finding (severity Medium, confidence high, lens `visual check`, the screen as the location, `design-deviation: <text>`) with the result `blocker`, and a `- F-##:` line in `## Blockers`. Why: the user decides between the design and the build.
- The `verify` item records the result: `visual check: <screens compared>` or `visual check skipped: <reason>` (no frame of this initiative, the design-tool MCP not reachable, `<file> not open in <tool>`, no browser, or `temporary home test failed`). Why: a skipped check must be visible to the user.

## Done when

- Each screen with a high-fidelity design of the current initiative was compared, and its deviations fixed or stated as a blocker; or the `verify` item records `visual check skipped: <reason>`.
- No image is left in `.specstral/.local/tmp/`.
