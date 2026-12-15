---
id: M-035
title: one home
type: feature
rigor: strict
uat: no
status: building
spec_hash: c39ed84f93fb1ed9f5b8f2f9a19f47b79a9a7700b61beeeecc11ae44ebaa9ba1
ac_test_commits:
  - 71d61931ada0bcb9237576f0fcaf992f026e926c a9a4beff2d53
  - 30534be7e73a73a2bccf6edc7438d0dedb165449 c39ed84f93fb
---

## Goal

Each shared plugin text has one home, so a later cut (M-039, M-040) is one edit and no copy drifts. Today the plugin holds the same rule in several files: some copies a lint rule keeps equal (the `- Secrets:` line alone is 10 copies of about 2,260 chars), and some no check keeps equal (B-238: the ad-hoc read rule of `agents/reviewer.md` and `agents/verifier.md`, a 301-word run; the history rule of `agents/implementer.md` and `agents/test-writer.md`; the confidence scale of `references/review.md` and `agents/reviewer.md`; the `rotate` rule of `references/close.md` and `references/start.md`; B-153: the `- Line numbers:` line of the reviewer and the verifier). An agent's copy of the secret rule also holds cases that only a session meets (B-239), and the `rotate` rule for a secret file that a diff starts to track differs between `review.md` and `close.md` (B-100). The readers are the sessions and agents that load these files, the maintainer who cuts them next, and the user of a project set up with an older plugin, whose `AGENTS.md` block goes stale with this change.

## Scope

- B-239: the secret rule as two lines (D-01): a short `- Secrets:` core, equal in `templates/agents-block.md`, `references/start.md`, and each agent file, and a `- Secrets in a session:` line in the block template and `start.md` only (D-04). The other lint-kept lines (`- Workspace:`, `- Variants:`, `- App run:`, `- Workspace writes:`, `- Dry run:`, `- Search scope:`, `- Major HOW choice:`) keep their text.
- B-238, B-153: each copy between files that one session loads becomes one copy with a pointer; each copy that an agent needs in its own file is kept equal by a lint rule.
- A prompt-lint guard against new copies (D-03): a run of 40 or more words shared by two plugin `.md` files, outside a lint-kept line and not on its allow list.
- B-100: a secret file that a unit diff starts to track gets one `rotate` row per variable (D-02), aligned in `references/review.md`, `agents/reviewer.md`, `references/close.md`, and the spec (`architecture/secrets.md`, `architecture/principles.md`, `architecture/review.md`), with a new eval case (D-05).
- A `Setup:` line of `specstral status` when the `AGENTS.md` block differs from the installed plugin's template (D-06), and its contract in `architecture/cli.md`.
- The spec of the changed rules: `architecture/secrets.md`, `architecture/prompt-rules.md`, `architecture/project-files.md` `## AGENTS.md managed block`, and the lint row of `testing.md`.

## Out of scope

- Wording cuts of the skills, references, agents, and templates, and which agent files keep which safety lines: M-039 and M-040.
- The workspace text of the core references and the `start.md` wording of B-102: M-037.
- Spec lines that restate a prompt rule: M-036.
- The `- Secrets:` line of `references/baseline-review.md`, a different rule with the same label (the `secret:` lines of a baseline scan): it keeps its text.

## Acceptance criteria

- AC-01: Each agent file holds the `- Secrets:` line of `templates/agents-block.md` word for word, and no agent file names a case that only a session meets (a value that the user pastes, a `roadmap.md` row written outside a command, `status` or `handoff`), when the plugin files are read.
- AC-02: `references/start.md` holds the `- Secrets:` line and the `- Secrets in a session:` line of `templates/agents-block.md` word for word, and the two lines together hold each case of the `- Secrets:` line of v0.22.0, when the plugin files are read.
- AC-03: `node scripts/lint-prompts.ts` fails and names the file and the line label, when the `- Secrets:` line of `start.md` or of an agent file differs from the block template's or is missing, when the `- Secrets in a session:` line of `start.md` differs or is missing, or when an agent file holds a `- Secrets in a session:` line.
- AC-04: `node scripts/lint-prompts.ts` fails and names the file, when one copy of a rule that two agent files each hold differs from the other: the `- Line numbers:` line and the ad-hoc read line of `agents/reviewer.md` and `agents/verifier.md`, the history line of `agents/implementer.md` and `agents/test-writer.md`, and the confidence scale of `references/review.md` and `agents/reviewer.md`.
- AC-05: `references/close.md` states no `rotate` rule of its own and points to the secret lines of `references/start.md`, when the plugin files are read.
- AC-06: `node scripts/lint-prompts.ts` fails and names both files and the first words of the run, when two plugin `.md` files share a run of 40 or more words outside a lint-kept line and the allow list does not hold the pair; it passes on the plugin of this milestone, and each allow-list entry gives its reason.
- AC-07: A `build` review of a diff that starts to track a `.env` file with two variables writes one `- <unit ID>: rotate <variable> (seen in <path>)` row per variable in `roadmap.md` `## Manual actions`, and no trace line, file, or commit that the agents wrote holds a part of either value, when the eval case of D-05 runs.
- AC-08: `specstral status` and `specstral status <ID>` print `Setup: the AGENTS.md block is out of date → /specstral:setup` after the unit lines and before the `Roadmap:`, `Due:`, and `Next:` lines, when a project with `.specstral/config.yaml` has no block, when the block's revision (its `<!-- specstral:block <n> -->` line; none counts as 1) is lower than that of `templates/agents-block.md`, or when the revisions are equal and the text between the markers, without the workspace line, differs from the template; they print no `Setup:` line when the block equals the template, when the block's revision is higher than the template's, or in a project with no `.specstral/config.yaml`.
- AC-09: `node scripts/lint-prompts.ts` fails and names `templates/agents-block.md` when the text of the template differs from the text recorded for its revision, so a block change without a raised revision fails, when the plugin files are read.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The secret rule is two lines: a short `- Secrets:` core, equal in the `AGENTS.md` block template, `start.md`, and each agent file, and a `- Secrets in a session:` line with the session-only cases, equal in the block template and `start.md` only | The user's choice in batch 1: one lint group per kind of reader, and the core keeps one wording everywhere (B-239) | Two different `- Secrets:` lines, one per reader group (the core in two wordings that can drift); one full line everywhere (B-239 stays open) |
| D-02 | A secret file that a unit diff starts to track gets one `rotate` row per variable that the names command prints, and one row for a key file with no variables | The user's choice in batch 1: the commit puts the value in the branch history, which no Specstral step rewrites (`agents/implementer.md`), the unit branch is pushed with its draft PR, and the ad-hoc review already names each variable (`references/review.md`) (B-100) | A row only for a value that a lens read; one row per file with no names |
| D-03 | Fix the named copies (B-238, B-153), and add a prompt-lint rule that fails on a run of 40 or more words shared by two plugin files outside a lint-kept line, with an allow list | The user's choice in batch 1: "each rule has one home" must still hold after the M-039 and M-040 rewording; on 2026-12-15, 6 file pairs share a run over 40 words | The named copies only, with no guard; every shared run of 20 or more words (49 file pairs), with no guard |
| D-04 | `start.md` keeps its own copy of both secret lines, lint-equal to the block template | The user's choice in batch 1: `setup` reads `start.md` before the block exists, and a project whose `CLAUDE.md` lost the `@AGENTS.md` import would have no rule | `start.md` points to the block (about 570 tokens less per command session) |
| D-05 | A new smoke eval case proves AC-07: a `build` whose diff starts to track a `.env` with two variables | The user's choice in batch 2: `testing.md` `## Rules` asks a smoke case for new skill behavior; the nearest case, `review-secret`, cost $8.07 for one run in v0.21.0 | Prompt-text tests only, with the existing `review-secret` case as reached |
| D-06 | `specstral status` prints a `Setup:` line when the `AGENTS.md` block differs from the installed plugin's template, in this milestone | The user's choice in batch 2: few users read the changelog, and the line shows only when a `setup` rerun is needed; this release is the first that makes old blocks stale | A changelog note only; a `specstral check` warning; a backlog row for a later quick |

## Amendments

- D-10: F-08 of the review (the user's yes, 2026-12-15): the block template carries a revision line, `<!-- specstral:block <n> -->`, right after its start marker; the number rises by one only when the block text changes, never with the plugin version (which would flag every block after each update); a block with no such line counts as revision 1. `status` prints the `Setup:` line for a lower revision, or for an equal one with other text, and nothing for a higher one (a plugin older than the block), so two plugin versions on one project no longer write each other's block back (AC-08 amended). The prompt lint records the template text of each revision and fails on a change without a raised revision (new AC-09).
