#!/usr/bin/env bash
# The sample project in the "built" state (evals/_fixture/sample.sh), then the
# release of I-001 that stopped after the merge: the release commit is merged
# into main, and the tag v0.1.0 is missing. Ends on main.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" built
cp "$here/../_fixture/released/CHANGELOG.md" .
"$here/../../plugin/bin/specstral" set I-001 released >/dev/null
git add -A
git commit -q -F - <<'MSG'
chore: release v0.1.0

Refs: I-001
MSG
git switch -q main
git merge -q --no-ff --no-edit i-001-bookmarks-cli
