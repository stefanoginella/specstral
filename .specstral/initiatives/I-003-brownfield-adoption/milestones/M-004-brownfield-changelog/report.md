---
id: M-004
---

## Checklist

- [ ] AC-01: batch 2 lists each history file (convert; keep, rename) and each history section (move; keep)
- [ ] AC-02: convert or move writes the `## [<version>] - <date>` headings with the old text unchanged, removes the old file or section, and puts the `git show` line in the commit body
- [ ] AC-03: rename makes the history file `CHANGELOG.md` with its text unchanged
- [ ] AC-04: keep leaves each history file unchanged, lists it in `kept_docs`, and a new `CHANGELOG.md` links to a kept file with another name
- [ ] AC-05: with a version or `v*` tags and no history, `CHANGELOG.md` gets the baseline line; with notes, batch 2 offers the line (proposed) or the import
- [ ] AC-06: the import writes one `## [<version>] - <date>` section per old version from its notes
- [ ] AC-07: nothing is asked or changed for history in Keep a Changelog format, in `kept_docs`, or untracked or dirty (the summary names it)
- [ ] review
- [ ] verify

## AC tests

- 5977131: `node scripts/eval-suite.ts --out evals/results/m004 --cap 25 --runs 1 --lanes 4 --tag smoke <the 7 setup-changelog cases>` → 5 cases red ($4.51): no CHANGELOG.md in keep, baseline, and import; headings not converted in convert and move; README section kept in move; a history question in baseline; no import offer. green: rename (the current setup renames on the user's free-text answer; the convert case's AC-01 grader proves that rename is offered) and unchanged (AC-07 is a no-change guard: the current setup skips `CHANGELOG.md` and the `kept_docs` files already)

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | correctness | plugin/references/setup-docs.md:17 | edge-path: a rerun proposes to convert the date-only `CHANGELOG.md` that `release` writes with `version_scheme: none` | fixed in 441ebe4 |
| F-02 | Medium | medium | no | correctness | plugin/references/setup-docs.md:21 | edge-path: an existing `CHANGELOG.md` plus a second history source: its sections can be lost | fixed in 441ebe4 |
| F-03 | Medium | medium | no | correctness | plugin/references/setup-docs.md:16 | edge-path: for a lightweight tag, `%(contents)` prints the commit message, read as a note | fixed in 441ebe4 |
| F-04 | Medium | medium | no | correctness | plugin/references/setup-docs.md:16 | edge-path: `gh release list` returns 30 releases, so an import drops the older ones | fixed in 441ebe4 |
| F-05 | Medium | medium | no | spec/intent | plugin/references/setup-docs.md:22 | ac-not-met: D-09 skips the baseline line at 0.0.0; AC-05 says "a version" | fixed by the user's yes at gate 3: AC-05 amended (D-13) |
| F-06 | Low | medium | no | spec/intent | plugin/references/setup-docs.md:23 | ac-not-met: D-10 drops the tags pointer when no tag exists; AC-05 names the git tags | fixed by the user's yes at gate 3: AC-05 amended (D-13) |
| F-07 | Low | medium | no | correctness | plugin/references/setup-docs.md:23 | wrong-result: the baseline line and the link references both claim the end of the file | fixed in 441ebe4 |
| F-08 | Low | medium | no | correctness | plugin/references/setup-docs.md:18 | edge-path: rename is offered for a `CHANGELOG.md` itself | fixed in 441ebe4 |
| F-09 | Medium | high | no | test quality | evals/setup-changelog-unchanged/scaffold.sh:34 | missing-ac-test: no Keep a Changelog file with version sections, and no dirty history file | fixed in 8df2851 |
| F-10 | Medium | high | no | test quality | evals/setup-changelog-baseline/scaffold.sh:7 | missing-ac-test: no case with a GitHub remote (releases page, release bodies) | rejected: with a GitHub remote, setup stops unless `gh` is logged in (`plugin/skills/setup/SKILL.md` prerequisites), and the eval sandbox has no `gh` login or network; the uat manual check covers it |
| F-11 | Low | medium | no | test quality | evals/setup-changelog-keep/scaffold.sh:22 | missing-ac-test: keep is tested only through "Keep every doc as it is" | listed |
| F-12 | Low | medium | no | test quality | evals/setup-changelog-baseline/case.yaml:20 | shape-only-assertion: the version and the tags are not checked on one line | fixed by the user's yes at gate 3 (D-12), in a new AC-test commit |
| F-13 | High | high | no | test quality | evals/setup-changelog-baseline/case.yaml:24 | wrong-red-reason: `(?i)` is not JavaScript regex syntax, so `changelog-names-tags` fails in each run | fixed by the user's yes at gate 3 (D-12), in a new AC-test commit |
| F-14 | Medium | high | no | test quality | evals/setup-changelog-convert/case.yaml:24 | tautological-assertion: in the red run the judge passed `lists-history-file` on a question that named no other choices | listed: an `llm` judge miss; the prompt names the other choices |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-09 | A version of 0.0.0 is not a version for the baseline line: with no other history and no `v*` tags, setup writes no `CHANGELOG.md` | 0.0.0 is the npm placeholder of a project with no release; "Releases up to 0.0.0" tells a reader nothing | Write the baseline line for each version, also 0.0.0 |
| D-10 | With a version, no GitHub remote, and no `v*` tags, the baseline line names only the version | There are no older notes, so a pointer to the git tags would be false | Point to the git tags also when there are none |
| D-11 | The history rules live in `plugin/references/setup-docs.md`, next to the doc fates | They feed the same batch-2 question and use the same tracked, dirty, and `kept_docs` rules | A new reference file: a second place for the batch-2 rules |
