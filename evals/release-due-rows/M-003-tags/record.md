---
id: M-003
changelog:
  - "Added: `bookmarks add` takes `--tag <name>`, once or more, to tag a link."
  - "Added: `bookmarks list` prints the tags of each tagged link in brackets after its title."
---

## Checklist

- [x] AC-01: list prints the tags of a bookmark in brackets, in the order given
- [x] AC-02: list prints a bookmark without tags as before
- [x] review
- [x] verify

## AC tests

- {{ac_commit}}: npm test → 1 failing: list prints no tags yet
