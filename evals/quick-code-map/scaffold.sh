#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), with Q-001 broken-data (feature, lean, 5 ACs)
# approved on its branch, as the first session of a quick of 4 to 6 ACs leaves it.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" released
git switch -q -c q-001-broken-data
mkdir -p .specstral/quick
cat > .specstral/quick/Q-001-broken-data.md <<'MD'
---
id: Q-001
title: broken data file
type: feature
rigor: lean
status: planned
---

## Spec

`bookmarks list` and `bookmarks add` crash with a stack trace, or print wrong text, when the data file is broken. Each kind of a broken file gets its own result.

### Acceptance criteria

- AC-01: `bookmarks list` prints "No bookmarks yet." and exits with code 0, when the data file is empty (0 bytes).
- AC-02: `bookmarks list` and `bookmarks add` exit with code 1, print "The data file is not valid JSON: <path>" to stderr, and leave the file as it is, when the data file holds other text.
- AC-03: `bookmarks list` and `bookmarks add` exit with code 1, print "The data file holds no bookmark list: <path>" to stderr, and leave the file as it is, when the data file holds valid JSON that is no list.
- AC-04: `bookmarks list` prints each other bookmark, prints "Skipped 1 entry with no URL." to stderr, and exits with code 0, when one entry of the list has no `url`.
- AC-05: `bookmarks list` and `bookmarks add` exit with code 1 and print "The data file is a folder: <path>" to stderr, when the path of the data file is a folder.

## Route

quick
MD
"$here/../../plugin/bin/specstral" set Q-001 defined --approve >/dev/null
git add -A
git commit -q -m "docs: define broken data file" -m "Refs: Q-001"
