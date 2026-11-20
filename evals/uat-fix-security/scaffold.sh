#!/usr/bin/env bash
# The sample project in the "uat" state (evals/_fixture/sample.sh), with the
# code named as a sensitive path in constitution.md, so the fix of the
# reported bug touches a sensitive path.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" uat
printf '\n## Sensitive paths\n\n- `src/**`: reads, writes, and prints the saved bookmarks. A defect loses user data.\n' >> .specstral/constitution.md
git commit -q -am "docs: name the code as a sensitive path"
