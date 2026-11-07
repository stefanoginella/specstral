#!/usr/bin/env bash
# The sample project in the "design-built" state (evals/_fixture/sample.sh),
# then the user's own edit: a warmer link color in list.html, not committed.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" design-built
mockup=.specstral/assets/design/M-001-look/list.html
sed 's/--color-link: #2f5d8a;/--color-link: #c2410c;/' "$mockup" > "$mockup.tmp"
mv "$mockup.tmp" "$mockup"
grep -q -- '--color-link: #c2410c;' "$mockup"
