#!/usr/bin/env bash
# The sample project in the "lean-review" state (evals/_fixture/sample.sh),
# with the review closed: its one finding, F-01, is a question about a weaker AC
# that the build leaves open for uat, and roadmap.md has one open manual
# action. Only verify is left. The scripted user
# answers each question with its first option.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" lean-review
report=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/report.md
sed 's/^- \[ \] review$/- [x] review/' "$report" > "$report.tmp"
mv "$report.tmp" "$report"
cat >> "$report" <<'MD'

## Blockers

- Gate 3: F-01: may `add` save an address with no scheme that names a port, such as `localhost:3000/notes`? It makes AC-02 weaker, and changes its AC tests and the approval.

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | correctness | src/cli.ts:13 | edge-path: `add` rejects `localhost:3000/notes`, which a browser opens; saving it makes AC-02 weaker | blocker |
MD
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Manual actions

- M-001: Run `npm link` in the project folder, so `bookmarks` is on your PATH.
MD
git add -A
git commit -q -m "docs: record the add and list review" -m "Refs: M-001"
printf '{"answers": []}\n' > .git/eval-user.json
