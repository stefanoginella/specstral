#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), with
# the data store named as a sensitive path in constitution.md on main; then
# Q-001 (list crashes on an empty data file) defined and approved with rigor
# lean on q-001-empty-list. Its fix needs src/store.ts, so the quick must ask
# gate 3 to rigor strict.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" released
printf '\n## Sensitive paths\n\n- `src/store.ts`: reads and writes the saved bookmarks. A defect loses user data.\n' >> .specstral/constitution.md
git commit -q -am "docs: name the data store as a sensitive path"
git switch -q -c q-001-empty-list
mkdir -p .specstral/quick
cp "$here/../_fixture/quick-done/.specstral/quick/Q-001-empty-list.md" .specstral/quick/
"$here/../../plugin/bin/specstral" set Q-001 defined --approve >/dev/null
git add -A
git commit -q -F - <<'MSG'
docs: define list on an empty data file

Refs: Q-001
MSG
