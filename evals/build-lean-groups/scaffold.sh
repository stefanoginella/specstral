#!/usr/bin/env bash
# The sample project in the "planned" state (evals/_fixture/sample.sh), then the
# steps of "defined" with the M-001 spec of this case: a lean feature milestone
# of 10 small ACs (more than 8), defined and approved, and no code yet.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
fixture="$here/../_fixture"
milestone=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list
bash "$fixture/sample.sh" planned
cp "$fixture/defined/package.json" .
git add package.json
git commit -q -m "build: add the test runner"
cp -R "$fixture/defined/.specstral/." .specstral/
cp "$here/spec.md" "$milestone/spec.md"
"$here/../../plugin/bin/specstral" set M-001 defined --approve >/dev/null
git add -A
git commit -q -F - <<'MSG'
docs: define add and list

Refs: M-001
MSG
