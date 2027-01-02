#!/usr/bin/env bash
# The sample project in the "docs-built" state (evals/_fixture/sample.sh), two commits back: the bookmarks code on
# main, and M-001 usage-docs (docs, lean, uat: no) approved, with no README yet.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" docs-built
git checkout -q -B i-001-bookmarks-cli HEAD~2
grep -q '^status: defined$' .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-usage-docs/spec.md
