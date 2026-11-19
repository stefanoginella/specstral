# Roadmap

## Later

- Extend slots (R-001).
- Feedback loop (R-001).
- ADRs (R-001).
- Glossary check (R-001).
- Inbox, `/specstral:inbox` (R-001).
- Ad-hoc review, `/specstral:review`, with its whole-repo baseline mode (R-001).
- Branching modes `per-milestone` and `trunk` (R-001).
- CalVer (R-001).
- Packs (R-001).
- Core types `content` and `ops` (R-001).
- Codex plugin (R-001).

## Backlog

- B-001: Deploy marker on the `Gate 3: live write:` line (a contract change): today `uat` and `release` tell a deploy that the unit asks for only by the unit spec (seen in `uat-live-write` run 1 of the v0.1.0 release suite). (added 2026-11-15)
- B-002: `plan` hardening, if the variance comes back: step 2 keeps the frontmatter that `specstral new I` wrote; a `Done when` check that the rows show the IDs that `specstral new M --in` printed. (added 2026-11-15)
- B-003: Pause rule: a user who asked the session to wait made the model write a `- Pause:` line in `## Blockers` (not a contract line) to end the Stop-hook loop (seen in the v0.1.0 manual check M8). (added 2026-11-15)
- B-004: Rejected Lows of the v0.1.0 review: the pronoun "remove it" in the `build-rules.md` Deploy bullet; the `deploy-blocker-last` grader counts `2>&1` as a write and does not see `perl -pi`. (added 2026-11-15)
- B-005: Rule: a review of a change to `plugin/` adds a prompt-rules lens (`architecture/prompt-rules.md`) and a privacy lens (the privacy rules of `constitution.md` `## Non-negotiables`). (added 2026-11-15)
- B-009: Run the 8 `quick-*` smoke cases with the next change that reaches them: setup removed a spec citation from `plugin/skills/quick/SKILL.md` and from CLI hints, with no eval run. (added 2026-11-15)
- B-010: Brownfield `setup` gets the code facts through read-only explore agents above a repo size limit, so the main context keeps only facts with sources. The doc moves stay in the main session (no fact dropped). (added 2026-11-15)
- B-011: Rename or merge `architecture/acceptance-and-tests.md` (product AC and test rules): its name reads like `testing.md` (this repo's tests). Options: `ac-and-test-rules.md`, or merge into `define-build-uat.md`. (added 2026-11-15)
- B-012: Watch cross-area changes after the spec split into area files: a change that touches 4+ area files means the split is wrong. (added 2026-11-15)
- B-013: Area-file cap (12,000 chars): measure before a change. Many reads of 3+ area files per unit: files too small; big files read for one line: lower the cap. (added 2026-11-15)
- B-014: `status` warns about outside commits: commits on the default branch since the last release that are not from `setup` or a release merge. Today only a rule forbids them (`git.md` `## Branching`), and nothing detects them. (added 2026-11-15)
- B-015: `release` lists the outside commits on the default branch (B-014) in the gate-2 list and asks for their changelog entries, so the bump and the notes include them. Today they go out with no entry, because bumps come from units. (added 2026-11-15)
- B-016: Adopt path for outside work: `quick` accepts an existing branch or PR (for example, of an open-source contributor), writes the `Q-###` record, reviews its diff, and releases it. Today such a PR has no unit, no review, and no changelog entry. (added 2026-11-15)
- B-017: Brownfield changelog: `setup` finds the history file (any name or format) and the old release notes (tags, GitHub releases), and asks: keep, rename to `CHANGELOG.md`, or convert. With no changelog, the first `CHANGELOG.md` gets a baseline line for the older versions. Import of real release notes only on a yes. (added 2026-11-15)
- B-018: Duplicate IDs between clones: the skills run `git fetch` before `specstral new` (the scan reads remote-tracking refs), and the project CI runs `specstral check` on each PR. Today two clones can take the same ID before they push. (added 2026-11-15)
- B-019: `specstral renumber <ID>`: moves a duplicate global ID to the next free ID. Easy for a `B` row. A unit with commits keeps its old ID in the `Refs:` trailers, so decide that rule first. Today no verb repairs a duplicate. (added 2026-11-15)
- B-020: ID scan speed: the history scan of `specstral new` (`git log --all --patch`) grows with the commits that change `.specstral/`, and fails above 256 MB of output. Options: `-U0`, a cache of the scanned ref tips, a streamed read. Measure before a change. (added 2026-11-15)
- B-021: `cli.md` ID allocation text: say that the scan reads the history of all refs (the code does; the text says "all refs"), and add why there is no tracked counter file: it is per branch, so parallel branches take the same ID and conflict at merge. (added 2026-11-15)
- B-022: `AGENTS.md` block route line (a contract change): for a product change asked outside a command, the agent names the route first (`quick`, `plan`, or a backlog row), one time; on the user's "do it directly", it obeys. Soft rule; B-014 to B-016 catch the rest. (added 2026-11-15)
- B-023: Brownfield `setup`, also a rerun, compares `AGENTS.md` outside the block and `CLAUDE.md` with the block and the `.specstral/` files. The doc-fate question lists each line that repeats or contradicts them, with a fix: delete, move to `constitution.md`, or keep; setup changes a line only on the user's yes. Today setup fixes only links there, so copies and conflicts stay (seen in this repo's setup: about 10 copies, 3 conflicts). (added 2026-11-15)
- B-024: The `config.yaml` template names, in comments, the agents that each role covers (`lean`, `strict`, `strict_deep`, `mechanical`) and the allowed efforts, so a user knows what a value changes. Today only the plugin references say it. This repo's `config.yaml` has the text already. (added 2026-11-15)
- B-042: Rule: tests create temp folders only through `tempDir()` of `test/helpers.ts`, never with a direct `mkdtempSync`; a lint or a test could check it. Why: a direct one leaks folders on each run (Q-003). (added 2026-11-19)

## Manual actions

- setup: When the repo is public, protect `main` on GitHub (no direct or forced push, PR only, admins included): rerun /specstral:setup.
