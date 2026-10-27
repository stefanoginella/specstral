#!/usr/bin/env bash
# The sample project in the "planned" state (evals/_fixture/sample.sh), with
# the M-001 stub proposed as strict.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" planned
stub=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/spec.md
sed 's/^rigor: lean$/rigor: strict/' "$stub" > "$stub.tmp"
mv "$stub.tmp" "$stub"
git commit -q -am "docs: propose strict rigor for add and list" -m "Refs: M-001"
