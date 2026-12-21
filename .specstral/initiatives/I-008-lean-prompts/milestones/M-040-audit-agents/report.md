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
- [ ] AC-08: the define and plan manual check of the template sections and comments
- [ ] review
- [ ] verify

## AC tests

- c53aaff: node --test test/audit-agents.test.ts → 3 failing of 26: the 7 agent files at their 1702287 sizes, each cap above its size rounded up (AC-01); 18 "never" lines without a reason, 7 in agent files and 11 in template comments (AC-04); no `## Manual check` (AC-08). Green by design: the self-tests of each check, the `plan` cap (15,100 already), the AC-02, AC-03, and AC-05 head checks with no cut yet, and AC-06 (the `## B-275` section and B-285); AC-07 is a comment on the 29 core cases

## Cut list

Each rule or comment sentence cut since 1702287, one line each: `- <file>: <category>: "<opening words>": <reason>` (M-039 D-08).

- agents/researcher.md: thinking-verify: "No file changed.": a Done-when line that restates the Read-only invariant of the same file
- agents/explorer.md: thinking-verify: "Each `fact:` line holds one fact and names its source.": a Done-when line that restates the Goal (one line per fact with its source) and the `## Return` format
- agents/explorer.md: thinking-verify: "A `<recon>` or `<critic>` return: each `area:` line": a Done-when line that restates the `<recon>` and `<critic>` formats of `## Return`
- agents/explorer.md: thinking-verify: "No file changed.": a Done-when line that restates the Read-only invariant of the same file
- agents/implementer.md: thinking-verify: "No AC test changed.": a Done-when line that restates the AC-test invariant ("Never edit an AC test")
- agents/implementer.md: thinking-verify: "Each commit has its `Refs:` trailer (a client": a Done-when line that restates the commits, History, and temporary-file invariants
- agents/checker.md: thinking-verify: "No tracked file changed, and no temporary worktree": a Done-when line that restates the Read-only invariant (worktrees removed)
- agents/test-writer.md: thinking-verify: "The AC-test commit holds only test files, and": a Done-when line that restates the AC-test commit invariant and the no-stub rule
- agents/test-writer.md: thinking-verify: "No commit was rewritten, and no temporary files": a Done-when line that restates the History invariant
- agents/verifier.md: thinking-verify: "A `plausible` verdict names a reachable trigger; a": a Done-when line that restates the Verdicts invariant
- agents/verifier.md: thinking-verify: "No project file changed, and no temporary home": a Done-when line that restates the Read-only invariant
- agents/reviewer.md: thinking-verify: "Each finding has all fields, a `file:line` location": a Done-when line that restates the Acceptance bar, the Quote rule, the security threat model, and the `## Return` format
- agents/reviewer.md: thinking-verify: "A re-review names the proving check of each": a Done-when line that restates the Proof of a fix invariant
- agents/reviewer.md: thinking-verify: "The `Checked:` line names the lenses, the files": a Done-when line that restates the `Checked:` and `Files not read:` lines of `## Return`
- agents/reviewer.md: thinking-verify: "No project file changed, and no temporary home": a Done-when line that restates the Read-only invariant
- templates/architecture.md: enforced: "Remove each comment when you fill its section.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one
- templates/architecture.md: enforced: "Remove this comment when you fill the file.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one
- templates/changelog.md: enforced: "Remove this comment when you fill the file.": references/setup-docs.md has setup remove the template comment, and the `specstral check` rule `template-comment` warns on a left one
- templates/constitution.md: enforced: "Remove each comment when you fill its section, and remove sections that stay empty.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one
- templates/constitution.md: enforced: "Remove this comment when you fill the file.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one
- templates/design.md: enforced: "Remove each comment when you fill its section, and remove sections that stay empty.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one
- templates/design.md: enforced: "Remove this comment when you fill the file.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one
- templates/initiative-plan.md: enforced: "Remove this comment when you fill the file.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one
- templates/milestone-plan.md: enforced: "Remove each comment when you fill its section.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one
- templates/milestone-plan.md: enforced: "Remove this comment when you fill the file.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one
- templates/milestone-spec.md: enforced: "Remove each comment when you fill its section, and remove sections that stay empty.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one
- templates/milestone-spec.md: enforced: "Remove this comment when you fill the file.": references/close.md has the writer remove each template comment and empty section of a file it wrote, and the `specstral check` rules `template-comment` and `empty-section` warn on a left one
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

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-06 | The eval cap of this build (AC-07, D-05): $210 | The user's choice at the start of the build, after the reach dry run: 165 cases at about $143 for one run, plus 3-run reruns; the B-275 runs are not needed, as the cause is in a reference (AC-06) | $180; drop the template comments to a backlog row ($140) |
