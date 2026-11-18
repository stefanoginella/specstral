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
