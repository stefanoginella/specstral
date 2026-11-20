---
id: M-004
changelog:
  - "Added: in an existing project, `/specstral:setup` finds your old release history (a changelog with any name or format, a changelog section of another doc, tag messages, GitHub release notes) and, after your yes, gives it one home in `CHANGELOG.md`: converted to Keep a Changelog headings with your text unchanged, renamed, moved, kept with a link, or imported."
  - "Added: an existing project with a version and no release history gets a `CHANGELOG.md` with a line that names the current version and where the older notes are."
---

## Summary

Built: brownfield `setup` finds the old release history by content (a history file with any name, a history section of another doc, annotated tag messages, GitHub release bodies) and, after the batch-2 yes, gives it one home in `CHANGELOG.md`: convert (Keep a Changelog headings, text word for word), rename, move, keep (with a baseline line that links to the kept file), or the import of the notes. With a version and no history, `CHANGELOG.md` gets a baseline line with no question. The rules live in `plugin/references/setup-docs.md` (D-11); the spec files and the writer tables name setup as a `CHANGELOG.md` writer. 8 new eval cases. Review: 17 findings, 2 fix rounds. Gate 3 amendments: D-12 (grader regex), D-13 (AC-05 edges), D-14 (judge criteria).

The `uat` blocker (the `no-history-question` judge false fail of setup-changelog-baseline) was decided at gate 3: D-15, AC-test commit 756e743, baseline 1.00 in 3 runs. Manual check in `uat` (this branch's plugin through `claude --plugin-dir`, on the eval sample projects): convert, rename, keep, move, baseline, import, and Keep a Changelog with a dirty history file each did what the ACs say; in a GitHub repo, its Keep a Changelog `CHANGELOG.md` was left unchanged with no question. The GitHub release-notes path (an import offer of release bodies, the releases-page baseline line) was not tried by hand or in evals (F-10).

## Checklist

- [x] AC-01: batch 2 lists each history file (convert; keep, rename) and each history section (move; keep)
- [x] AC-02: convert or move writes the `## [<version>] - <date>` headings with the old text unchanged, removes the old file or section, and puts the `git show` line in the commit body
- [x] AC-03: rename makes the history file `CHANGELOG.md` with its text unchanged
- [x] AC-04: keep leaves each history file unchanged, lists it in `kept_docs`, and a new `CHANGELOG.md` links to a kept file with another name
- [x] AC-05: with a version or `v*` tags and no history, `CHANGELOG.md` gets the baseline line; with notes, batch 2 offers the line (proposed) or the import
- [x] AC-06: the import writes one `## [<version>] - <date>` section per old version from its notes
- [x] AC-07: nothing is asked or changed for history in Keep a Changelog format, in `kept_docs`, or untracked or dirty (the summary names it)
- [x] review (1 combined reviewer, 2 fix rounds with re-reviews; 17 findings: 11 fixed, 2 rejected, 3 listed, 1 fixed by the gate-3 amendment)
- [x] verify: `npm run check` passes (278 tests, plugin and marketplace validate, budget ~839 tok, prompt lint 0); `specstral check M-004` 0 errors; smoke run of the 15 setup cases on the final plugin state (bfc6c81), all at 0.8 or more (`evals/results/m004`: the `-3` folders, keep-4 after an infra error, and the D-14 `--runs 3` folders), total $23.48 of the $25 cap; bundle skipped: no `src/` change; manual check skipped: it needs an interactive setup run with the installed plugin, and the user runs it in `uat`; visual check skipped: no UI; draft PR #1 updated, CI `check` green on the push and the PR

## AC tests

- 5977131: `node scripts/eval-suite.ts --out evals/results/m004 --cap 25 --runs 1 --lanes 4 --tag smoke <the 7 setup-changelog cases>` → 5 cases red ($4.51): no CHANGELOG.md in keep, baseline, and import; headings not converted in convert and move; README section kept in move; a history question in baseline; no import offer. green: rename (the current setup renames on the user's free-text answer; the convert case's AC-01 grader proves that rename is offered) and unchanged (AC-07 is a no-change guard: the current setup skips `CHANGELOG.md` and the `kept_docs` files already)

- 452d4a3: the same driver, case setup-changelog-baseline → green: the grader fix of D-12 checks behavior that f83749c and 441ebe4 already give (final smoke: baseline-3 at 0.90, `changelog-names-tags` passes)
- a4b72cf: the same driver, `--runs 3`, cases baseline, kac, unchanged, keep → green: the criteria change of D-14 checks behavior that the code already gives; kac 1.00, keep 1.00, unchanged 0.97, baseline 0.83 (judge false fails, fixed by D-15)
- 756e743: the same driver, `--cap 29 --runs 3 --lanes 1`, case setup-changelog-baseline → green: the criteria change of D-15 checks behavior that the code already gives; baseline-6 at 1.00 in 3 runs ($1.93); baseline-5 ($1.83, `--lanes 4`) had its judges skipped by the per-case cost ceiling in runs 2 and 3; total $27.24 of the $29 cap, raised by the user's yes
- 11410bd: `node -e` with the grader regex on the `.specstral/config.yaml` of the uat rename session → 1 failing: `changelog-in-kept-docs`, `kept_docs` lists only `README.md`; after 47505af, the driver with `--cap 31 --runs 3 --lanes 1`, case setup-changelog-rename → rename-4 at 1.00 in 3 runs ($2.01; total $29.25 of the $31 cap, raised by the user's yes); the user's choice B for the prompt fix of 47505af: the same driver, `--cap 36 --runs 3 --lanes 1`, the cases that check `kept_docs` → keep-6 1.00, brownfield-docs-2 1.00, unchanged-5 0.94 (2 judge false fails of the D-15 class, B-041); $5.43, total $34.67 of the $36 cap

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | correctness | plugin/references/setup-docs.md:17 | edge-path: a rerun proposes to convert the date-only `CHANGELOG.md` that `release` writes with `version_scheme: none` | fixed in 441ebe4 |
| F-02 | Medium | medium | no | correctness | plugin/references/setup-docs.md:21 | edge-path: an existing `CHANGELOG.md` plus a second history source: its sections can be lost | fixed in 441ebe4 |
| F-03 | Medium | medium | no | correctness | plugin/references/setup-docs.md:16 | edge-path: for a lightweight tag, `%(contents)` prints the commit message, read as a note | fixed in 441ebe4 |
| F-04 | Medium | medium | no | correctness | plugin/references/setup-docs.md:16 | edge-path: `gh release list` returns 30 releases, so an import drops the older ones | fixed in 441ebe4 |
| F-05 | Medium | medium | no | spec/intent | plugin/references/setup-docs.md:22 | ac-not-met: D-09 skips the baseline line at 0.0.0; AC-05 says "a version" | fixed by the user's yes at gate 3: AC-05 amended (D-13) |
| F-06 | Low | medium | no | spec/intent | plugin/references/setup-docs.md:23 | ac-not-met: D-10 drops the tags pointer when no tag exists; AC-05 names the git tags | fixed by the user's yes at gate 3: AC-05 amended (D-13) |
| F-07 | Low | medium | no | correctness | plugin/references/setup-docs.md:23 | wrong-result: the baseline line and the link references both claim the end of the file | fixed in bfc6c81 (441ebe4 left the template comment) |
| F-08 | Low | medium | no | correctness | plugin/references/setup-docs.md:18 | edge-path: rename is offered for a `CHANGELOG.md` itself | fixed in 441ebe4 |
| F-09 | Medium | high | no | test quality | evals/setup-changelog-unchanged/scaffold.sh:34 | missing-ac-test: no Keep a Changelog file with version sections, and no dirty history file | fixed in 8df2851 |
| F-10 | Medium | high | no | test quality | evals/setup-changelog-baseline/scaffold.sh:7 | missing-ac-test: no case with a GitHub remote (releases page, release bodies) | rejected: with a GitHub remote, setup stops unless `gh` is logged in (`plugin/skills/setup/SKILL.md` prerequisites), and the eval sandbox has no `gh` login or network; the uat manual check covers it |
| F-11 | Low | medium | no | test quality | evals/setup-changelog-keep/scaffold.sh:22 | missing-ac-test: keep is tested only through "Keep every doc as it is" | listed |
| F-12 | Low | medium | no | test quality | evals/setup-changelog-baseline/case.yaml:20 | shape-only-assertion: the version and the tags are not checked on one line | fixed by the user's yes at gate 3 (D-12), in a new AC-test commit |
| F-13 | High | high | no | test quality | evals/setup-changelog-baseline/case.yaml:24 | wrong-red-reason: `(?i)` is not JavaScript regex syntax, so `changelog-names-tags` fails in each run | fixed by the user's yes at gate 3 (D-12), in a new AC-test commit |
| F-14 | Medium | high | no | test quality | evals/setup-changelog-convert/case.yaml:24 | tautological-assertion: in the red run the judge passed `lists-history-file` on a question that named no other choices | listed: an `llm` judge miss; the prompt names the other choices |
| F-15 | Medium | high | no | spec/intent | plugin/references/setup-docs.md:20 | ac-not-met: the sections go into a `CHANGELOG.md` that was skipped as untracked or dirty | fixed in bfc6c81 |
| F-16 | Medium | medium | no | test quality | evals/setup-changelog-kac/case.yaml:31 | weak-assertion: the graders read the dirty `HISTORY.md` in the working tree, not the committed blob | rejected: graders run no git command and cannot read a blob (`architecture/evals.md` `## Graders`) |
| F-17 | Medium | medium | no | correctness | plugin/references/setup-docs.md:17 | edge-path: date-only headings count as Keep a Changelog format also under semver | fixed in bfc6c81 |
| F-18 | Medium | medium | no | test quality | evals/setup-changelog-baseline/case.yaml:41 | weak-assertion: the judge ignores the whole version-scheme question, so a history choice inside it would pass | rejected: no trigger cited; the version-scheme question offers only semver and none (`plugin/skills/setup/SKILL.md:36`) |
| F-19 | Low | medium | no | spec/intent | report.md:31 | plan-drift: the blocker left the report before the rerun of the new criteria was recorded | fixed in the uat close commit (the 756e743 `## AC tests` line) |
| F-20 | Low | high | no | test quality | evals/setup-changelog-rename/case.yaml:34 | missing-ac-test: the `changelog-in-kept-docs` regex accepts only a block list, not a flow list or a quoted entry | listed: the template and the setup skill write the block form; an AC-test change needs gate 3 |
| F-21 | Low | medium | no | test quality | evals/setup-changelog-rename/case.yaml:31 | missing-ac-test: no eval case reruns setup with a renamed `CHANGELOG.md` in `kept_docs` | listed: AC-03 names only the setup commit; the skip is the AC-07 `kept_docs` rule |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-09 | A version of 0.0.0 is not a version for the baseline line: with no other history and no `v*` tags, setup writes no `CHANGELOG.md` | 0.0.0 is the npm placeholder of a project with no release; "Releases up to 0.0.0" tells a reader nothing | Write the baseline line for each version, also 0.0.0 |
| D-10 | With a version, no GitHub remote, and no `v*` tags, the baseline line names only the version | There are no older notes, so a pointer to the git tags would be false | Point to the git tags also when there are none |
| D-11 | The history rules live in `plugin/references/setup-docs.md`, next to the doc fates | They feed the same batch-2 question and use the same tracked, dirty, and `kept_docs` rules | A new reference file: a second place for the batch-2 rules |

## UAT log

- change: a renamed `CHANGELOG.md` was not in `kept_docs`, so a setup rerun proposed to convert it again → D-16, fixed in 47505af
- routed: setup asked batch 1 and batch 2 as plain text in a GitHub repo, not with `AskUserQuestion`, and some batch-1 facts came as one paragraph → M-005
- accepted: 2026-11-19

## Learnings

- JavaScript regex refuses inline flags such as `(?i)`: B-040.
- `git tag --format='%(contents)'` prints the commit message for a lightweight tag; only the object type `tag` has a message of its own.
- A planned file named in a batch-1 fact list reads as a question to an `llm` judge (and to a user); a "no question" rule must also name the fact list.
- `scripts/eval-suite.ts` splits the cap left over the lanes, also for a single case: `--lanes 4` with one case set its cost ceiling to a quarter, and the judges of runs 2 and 3 were skipped. Run a single case with `--lanes 1`.
