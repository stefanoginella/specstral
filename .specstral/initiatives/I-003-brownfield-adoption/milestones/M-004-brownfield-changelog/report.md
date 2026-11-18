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

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-09 | A version of 0.0.0 is not a version for the baseline line: with no other history and no `v*` tags, setup writes no `CHANGELOG.md` | 0.0.0 is the npm placeholder of a project with no release; "Releases up to 0.0.0" tells a reader nothing | Write the baseline line for each version, also 0.0.0 |
| D-10 | With a version, no GitHub remote, and no `v*` tags, the baseline line names only the version | There are no older notes, so a pointer to the git tags would be false | Point to the git tags also when there are none |
| D-11 | The history rules live in `plugin/references/setup-docs.md`, next to the doc fates | They feed the same batch-2 question and use the same tracked, dirty, and `kept_docs` rules | A new reference file: a second place for the batch-2 rules |
