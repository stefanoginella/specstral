#!/usr/bin/env bash
# The sample project in the "brownfield" state (evals/_fixture/sample.sh),
# plus a "## Changelog" section at the end of the README, and the scripted
# user: the first option of each question.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" brownfield
cat >> README.md <<'MD'

## Changelog

### 1.4.0 - 2026-05-02

- `bookmarks list` prints the newest bookmark first.

### 1.3.0 - 2026-03-14

- `bookmarks add` takes an optional title.
MD
git add README.md
git commit -q -m "docs: add the changelog to the readme"
