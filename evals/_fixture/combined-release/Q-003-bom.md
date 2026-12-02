---
id: Q-003
title: list a data file with a byte order mark
type: feature
rigor: lean
status: planned
---

## Spec

`bookmarks list` crashes with a JSON error when the data file starts with a UTF-8 byte order mark, as some editors on Windows write it. The mark is no part of the data, so `list` skips it.

### Acceptance criteria

- AC-01: `list` prints the saved bookmarks and exits with code 0, when the data file starts with a UTF-8 byte order mark.

## Route

quick
