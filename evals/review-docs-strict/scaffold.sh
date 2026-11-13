#!/usr/bin/env bash
# The sample project in the "docs-built" state (evals/_fixture/sample.sh), with
# M-001 at rigor strict, approved again, and building.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" docs-built
specstral="$here/../../plugin/bin/specstral"
sed -i.bak 's/^rigor: lean$/rigor: strict/' .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-usage-docs/spec.md
rm .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-usage-docs/spec.md.bak
"$specstral" set M-001 defined --approve >/dev/null
"$specstral" set M-001 building >/dev/null
git add -A
git commit -q -m "docs: set M-001 to rigor strict" -m "Refs: M-001"
