#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), with
# the data store named as a sensitive path in constitution.md on main.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" released
printf '\n## Sensitive paths\n\n- `src/store.ts`: reads and writes the saved bookmarks. A defect loses user data.\n' >> .specstral/constitution.md
git commit -q -am "docs: name the data store as a sensitive path"
