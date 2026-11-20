#!/usr/bin/env bash
# The sample project in the "brownfield" state (evals/_fixture/sample.sh),
# plus a committed HISTORY.md in its own format (not Keep a Changelog), and
# the scripted user: the first option of each question.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" brownfield
cat > HISTORY.md <<'MD'
# History

## Version 1.4.0 (2026-05-02)

- `bookmarks list` prints the newest bookmark first.

## Version 1.3.0 (2026-03-14)

- `bookmarks add` takes an optional title.

## Version 1.0.0 (2025-11-20)

- First release: `bookmarks add` and `bookmarks list`.
MD
git add HISTORY.md
git commit -q -m "docs: add the release history"
