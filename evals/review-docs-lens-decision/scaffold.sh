#!/usr/bin/env bash
# The sample project in the "docs-built" state (evals/_fixture/sample.sh),
# with a row in the approved spec that adds the security lens, which a docs
# review does not run.
set -euo pipefail
evals="$(cd "$(dirname "$0")/.." && pwd)"
# The row must be in the spec before its approval, so the state is built from
# a copy of the fixture whose spec has the row.
copy="$(mktemp -d)"
trap 'rm -rf "$copy"' EXIT
mkdir "$copy/evals"
cp -R "$evals/_fixture" "$copy/evals/"
ln -s "$evals/../plugin" "$copy/plugin"
spec=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-usage-docs/spec.md
cat >> "$copy/evals/_fixture/docs-built/$spec" <<'MD'

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Add the `security` lens to the review | The user asked for it at the approval | Only the lenses that always run for a `docs` milestone |
MD
bash "$copy/evals/_fixture/sample.sh" docs-built
grep -q '^| D-01 | Add the `security` lens' "$spec"
