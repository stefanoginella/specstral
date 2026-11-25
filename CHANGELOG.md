# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/2.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.7.0] - 2026-11-25

### Changed

- The build, design, and setup references are shorter, with the same rules.

## [0.6.0] - 2026-11-22

### Changed

- A committed research file (`R-###`) is a record that no command edits: a correction is a new research file that names what it replaces, and a changed design is a decision of the unit that makes it.

## [0.5.0] - 2026-11-21

### Added

- `/specstral:setup` takes settings text on a rerun (`/specstral:setup set default_rigor to strict`) and changes only what it names, and its first question shows `default_rigor` and the agent models with a way to change them.

## [0.4.0] - 2026-11-20

### Changed

- `/specstral:uat` asks you only for the checks that need a person and names the rest with the test that proves them; `define` gives a milestone uat only when one of its ACs needs a person.

## [0.3.0] - 2026-11-20

### Added

- Each `/specstral:setup` run lists the lines of your `AGENTS.md` and `CLAUDE.md` files that repeat or contradict a Specstral rule, and offers to delete them or to move them into `.specstral/`.
- In an existing project, `/specstral:setup` finds your old release history (a changelog with any name or format, a changelog section of another doc, tag messages, GitHub release notes) and, after your yes, gives it one home in `CHANGELOG.md`: converted to Keep a Changelog headings with your text unchanged, renamed, moved, kept with a link, or imported.
- An existing project with a version and no release history gets a `CHANGELOG.md` with a line that names the current version and where the older notes are.
- In a big existing project (over about 100k tokens of tracked text), `/specstral:setup` gathers the facts from your code with read-only explorer agents, so your session keeps its context for the questions; its summary names the agents and the measured size.
- In a `lean` build, a diff that changes prompts, skills, agent files, `AGENTS.md`, or `CLAUDE.md` gets one more reviewer with the agent instructions lens.

### Changed

- The `config.yaml` comments name the agents of each `agents:` role, the new review agents included, and the allowed efforts; a setup rerun adds them and keeps your values.
- `/specstral:setup` lists each found fact (with its source), doc, history item, and agent-file line on its own line; in an existing project it shows the fact list as text, and its doc and line-fix question as text when it lists more than 5 lines.
- A question with long content (more than 5 lines of facts, list items, or rows, a table, or a code block) comes as markdown text in the chat with numbered questions and lettered choices, and you reply in the same session: a letter per question (`1A 2B`), free text, or "use your recommendations for the rest". Short batches keep the question tool.
- A gate question with long content (for example the spec at the approval of `/specstral:define`, or the release list) comes as text with its full content, and the command acts only after your yes.
- In a `lean` build, a High or Critical review finding without strong evidence gets a verifier at the `strict_deep` role instead of a rejection; a `plausible` vote gets a reproduction test first.
- A re-review calls a fix closed only when the check that proves it ran; the session runs that check, or the finding becomes a blocker for you.
- A re-review and a `uat` fix review add the security reviewer when the fix touches a sensitive path of `constitution.md`.
- `specstral status` follows the row order of an initiative's `## Milestones` table, so a milestone keeps its ID when a re-plan puts a new one before it; a folder with no row comes after the rows.
- `/specstral:plan` places a new milestone where the split puts it (never above a defined milestone), never renumbers a milestone, and records a dropped milestone's ID in a decision.
- The build rules give a background command that can hang a time limit, stop background work the session no longer waits for, and never poll it in the foreground.

### Fixed

- Setup no longer treats an `AGENTS.md` or `CLAUDE.md` in a subfolder as an old doc to move or delete.
- `specstral check` no longer reports a reference to a milestone ID that a removed row or folder retired; it reads the IDs from the git history.
- The `build` and `quick` Stop hook lets the session end its turn while a background command or monitor runs, not only a spawned agent, so an unattended build waits for a long check instead of polling it.

## [0.2.1] - 2026-11-19

### Fixed

- The test suite no longer leaves temp folders in the OS temp dir.

[0.7.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.7.0
[0.6.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.6.0
[0.5.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.5.0
[0.4.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.4.0
[0.3.0]: https://github.com/stefanoginella/specstral/releases/tag/v0.3.0
[0.2.1]: https://github.com/stefanoginella/specstral/releases/tag/v0.2.1
