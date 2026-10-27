---
id: Q-001
title: list on an empty data file
type: feature
rigor: lean
status: planned
---

## Spec

`bookmarks list` crashes with a JSON error when the data file is empty (0 bytes), for example after the user clears it by hand. An empty file holds no bookmarks, so `list` treats it like a missing file.

### Acceptance criteria

- AC-01: `list` prints "No bookmarks yet." and exits with code 0, when the data file is empty.

## Route

quick
