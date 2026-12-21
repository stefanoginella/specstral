---
id: M-040
---

## Checklist

- [x] AC-01: each agent file below its 1702287 size, each agent cap and the `plan` cap the new size rounded up
- [x] AC-02: each base rule of an agent file kept, or in the cut list with its file, category, and reason
- [x] AC-03: each agent file keeps its headings, `## Return`, lint-equal lines, confirmation rules, stops, and the Sonnet and implementer scope, stop, and real-check lines
- [x] AC-04: each "never" line of an agent file or a template comment names its scope and its reason
- [x] AC-05: each template comment keeps its contract, each other sentence kept or in the cut list
- [x] AC-06: the cause of the missing `rotate` rows of `review-env-file`, and its file
- [ ] AC-07: the reached smoke cases and the core cases at their M-034 baseline
- [x] AC-08: the define and plan manual check of the template sections and comments
- [x] review (lean: `combined` and `agent instructions`; no `security`: no sensitive path; no `documentation quality`: no command, option, or output a user sees changes; 10 findings, 8 fixed in 1 fix round, 2 Low listed; re-review: all 8 closed by reading the fixed text and the budget run, no new finding)
- [ ] verify

## AC tests

- c53aaff: node --test test/audit-agents.test.ts → 3 failing of 26: the 7 agent files at their 1702287 sizes, each cap above its size rounded up (AC-01); 18 "never" lines without a reason, 7 in agent files and 11 in template comments (AC-04); no `## Manual check` (AC-08). Green by design: the self-tests of each check, the `plan` cap (15,100 already), the AC-02, AC-03, and AC-05 head checks with no cut yet, and AC-06 (the `## B-275` section and B-285); AC-07 is a comment on the 29 core cases

## Cut list

Each rule or comment sentence cut since 1702287, one line each: `- <file>: <category>: "<opening words>": <reason>` (M-039 D-08).

- agents/researcher.md: thinking-verify: "No file changed.": a Done-when line that restates the Read-only invariant of the same file
- agents/explorer.md: thinking-verify: "Each `fact:` line holds one fact and names its source.": a Done-when line that restates the Goal (one line per fact with its source) and the `## Return` format
- agents/explorer.md: thinking-verify: "No file changed.": a Done-when line that restates the Read-only invariant of the same file
- agents/implementer.md: thinking-verify: "No AC test changed.": a Done-when line that restates the AC-test invariant ("Never edit an AC test")
- agents/implementer.md: thinking-verify: "Each commit has its `Refs:` trailer (a client": a Done-when line that restates the commits, History, and temporary-file invariants
- agents/checker.md: thinking-verify: "No tracked file changed, and no temporary worktree": a Done-when line that restates the Read-only invariant (worktrees removed)
- agents/test-writer.md: thinking-verify: "The AC-test commit holds only test files, and": a Done-when line that restates the AC-test commit invariant and the no-stub rule
- agents/test-writer.md: thinking-verify: "No commit was rewritten, and no temporary files": a Done-when line that restates the History invariant
- agents/verifier.md: thinking-verify: "A `plausible` verdict names a reachable trigger; a": a Done-when line that restates the Verdicts invariant
- agents/verifier.md: thinking-verify: "No project file changed, and no temporary home": a Done-when line that restates the Read-only invariant
- agents/reviewer.md: thinking-verify: "Each finding has all fields, a `file:line` location": a Done-when line that restates the Acceptance bar, the Quote rule, the security threat model, and the `## Return` format
- agents/reviewer.md: thinking-verify: "The `Checked:` line names the lenses, the files": a Done-when line that restates the `Checked:` and `Files not read:` lines of `## Return`
- agents/reviewer.md: thinking-verify: "No project file changed, and no temporary home": a Done-when line that restates the Read-only invariant
- templates/architecture.md: enforced: "Remove each comment when you fill its section.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one
- templates/architecture.md: enforced: "Remove this comment when you fill the file.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one
- templates/constitution.md: enforced: "Remove each comment when you fill its section, and remove sections that stay empty.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one
- templates/constitution.md: enforced: "Remove this comment when you fill the file.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one
- templates/design.md: enforced: "Remove each comment when you fill its section, and remove sections that stay empty.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one
- templates/design.md: enforced: "Remove this comment when you fill the file.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one
- templates/initiative-plan.md: enforced: "Remove this comment when you fill the file.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one
- templates/milestone-plan.md: enforced: "Remove each comment when you fill its section.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one once the milestone is past `planned`
- templates/milestone-plan.md: enforced: "Remove this comment when you fill the file.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one once the milestone is past `planned`
- templates/quick.md: enforced: "Remove each comment when you fill its section, and remove sections that stay empty.": the `quick` skill removes the other template sections and all comments, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one
- templates/quick.md: enforced: "Remove this comment when you fill the file.": the `quick` skill removes all template comments, and the `specstral check` rule `template-comment` warns on a left one
- templates/report-sibling.md: enforced: "Remove this comment when you fill the file.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one
- templates/report.md: enforced: "Remove each comment when you fill its section, and remove sections that stay empty.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one
- templates/report.md: enforced: "Remove this comment when you fill the file.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one
- templates/research.md: enforced: "Remove each comment when you fill its section.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one
- templates/research.md: enforced: "Remove this comment when you fill the file.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one
- templates/roadmap.md: enforced: "Remove each comment when you fill its section, and remove sections that stay empty.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one
- templates/roadmap.md: enforced: "Remove this comment when you fill the file.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one
- templates/testing.md: enforced: "Remove each comment when you fill its section, and remove sections that stay empty.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one
- templates/testing.md: enforced: "Remove this comment when you fill the file.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one
- templates/vision.md: enforced: "Remove each comment when you fill its section, and remove sections that stay empty.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one
- templates/vision.md: enforced: "Remove this comment when you fill the file.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one

## B-275

The cause of the missing `rotate` rows of `review-env-file` (AC-06, D-01).

- Trace: the kept trace of run 3 of `evals/results/m039-env` (score 0.83; failed graders `rotate-token-row` and `rotate-password-row`). The trace of the failed run of `evals/results/m039` was no longer kept.
- Cause: the session wrote both rows, but each with `(seen in .env.local, tracked by commit 14130ca)` after `rotate SYNC_BACKUP_TOKEN` and `rotate SYNC_DB_PASSWORD`, and the graders want the row to end at `(seen in .env.local)`. The extra clause first shows in the session's own write of `roadmap.md`; the lens returns had named the commit that tracks the file. A passing run (run 2) wrote the row with `(seen in .env.local)` only.
- File: `references/review.md`: its tracked-secret-file rule gives only the fragment `seen in <path>`, not the whole row form, so the session composes the row and may add the commit.
- Fix: not on this branch: the file is a reference, out of this milestone's scope; backlog row B-285.

## Manual check

Each run: `.specstral/.local/tmp/m040-manual.sh`, a fixture state of `evals/_fixture/sample.sh` in a `mktemp -d` folder (removed after), `claude -p` with `--plugin-dir` on this repo's `plugin/` at 14ddcdc (after fix round 1), `--setting-sources project,local`, Opus 5.5, `--max-turns 60`, stream-json; the user-not-available prompt of the eval cases, so each session goes on with its recommended answers. The check reads the written files against their templates (AC-08, D-04).

### define

Run: `claude -p "/specstral:define <the first milestone of the sample>"` on a fresh sample project (state `planned`); $0.55, 15 turns. The session drafted the spec and stopped at its gate-1 question, with 5 ACs and 4 decisions marked "Recommended, not asked".

- The written `spec.md` keeps the 5 template sections it filled (`## Goal`, `## Scope`, `## Out of scope`, `## Acceptance criteria`, `## Decisions`) and removed the 2 that stayed empty (`## Open questions`, `## Amendments`), as the template's remove rule asks.
- No template comment is left in the file.

### plan

Run: `claude -p "/specstral:plan Add tags to bookmarks: tag a link when you add it, and filter the list by a tag"` on a fresh sample project (state `setup`); $0.48, 10 turns: the first batch (scope, users, form) as text, with nothing written. Then the rerun with its answers, `claude -p "/specstral:plan … Answers: build the whole tool; private tool for me; command-line tool"` in the same folder; $0.74, 26 turns: an initiative with 3 milestones, committed on `i-001-bookmarks-cli`.

- The written initiative `plan.md` keeps 8 of the 9 template sections, all filled; it removed `## Risks`, which stayed empty (no risk). The plan also wrote `architecture.md` (10 of 11 sections; it removed `## Token file`, which only a UI project fills), `constitution.md`, `testing.md`, and `vision.md` (each with all its template sections).
- No template comment is left in any of the 5 files, though 4 of their templates lost their remove sentence in this milestone (close.md held the rule). `specstral check` in the sample project: 0 errors, 0 warnings.

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | spec/intent | report.md:51 | ac-not-met: the milestone-spec.md cuts name `specstral check` as their holder, but it never scans a milestone `spec.md` (`src/commands/check.ts:520`) | fixed in 20b6d4b (both sentences restored; their cut-list lines removed) |
| F-02 | Medium | high | no | agent instructions | report.md:51 | prompt-ambiguity: the cut reasons of milestone-spec, milestone-plan, quick, and changelog name a check that does not scan the file when it is filled | fixed in 20b6d4b (milestone-spec and changelog restored; the milestone-plan reasons now say the check warns once the milestone is past `planned`; quick's holder is the `quick` skill) |
| F-03 | Medium | medium | no | spec/intent | report.md:43 | ac-not-met: the changelog.md cut names setup-docs.md and `specstral check`, which hold nothing when `release` creates `CHANGELOG.md` | fixed in 20b6d4b |
| F-04 | Medium | medium | no | agent instructions | plugin/agents/explorer.md:57 | missing-stop: the cut left no done line for a `<recon>` or `<critic>` request of the Sonnet explorer | fixed in 2b3b362 (fixed though medium: the spec's Scope keeps the stop lines of the mechanical agents) |
| F-05 | Low | medium | no | agent instructions | plugin/agents/reviewer.md:149 | prompt-contradiction: with the re-review done line cut, the whole-diff line reads against reviewer.md:37 | fixed in 2b3b362 |
| F-06 | Low | low | no | agent instructions | plugin/agents/reviewer.md:55 | prompt-ambiguity: the added guard reason sits between "guard unit" and its definition | fixed in 2b3b362 |
| F-07 | Low | low | no | correctness | plugin/agents/reviewer.md:55 | regression: the same line; the colon no longer ties the definition to "guard unit" | fixed in 2b3b362 |
| F-08 | Low | medium | no | spec/intent | .specstral/architecture/cli.md:41 | constitution-break: the Why says the remove rule lives in a template comment, which most templates no longer hold | fixed in 14ddcdc |
| F-09 | Low | medium | no | test quality | test/audit-agents.test.ts:802 | shape-only-assertion: the AC-05 holder check matches the words of a reason, not whether the holder covers the file | listed (+1 more Low: test/audit-agents.test.ts:700, the AC-04 template reason check reads the whole comment, not the item) |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-06 | The eval cap of this build (AC-07, D-05): $210 | The user's choice at the start of the build, after the reach dry run: 165 cases at about $143 for one run, plus 3-run reruns; the B-275 runs are not needed, as the cause is in a reference (AC-06) | $180; drop the template comments to a backlog row ($140) |
