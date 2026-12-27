#!/usr/bin/env bash
# The sample project in the "lean-review" state (evals/_fixture/sample.sh),
# with the review closed: its one finding, F-01, is still open after
# fix round 2, so it waits for uat, and roadmap.md has one open manual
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

- F-01: two `add` runs at the same time can lose a bookmark: each reads the data file before the other one writes it; still open after fix round 2

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | Medium | high | no | correctness | src/store.ts:22 | race-condition: two `add` runs at the same time can lose a bookmark: each reads the data file before the other one writes it | blocker |
MD
cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Manual actions

- M-001: Run `npm link` in the project folder, so `bookmarks` is on your PATH.
MD
git add -A
git commit -q -m "docs: record the add and list review" -m "Refs: M-001"
printf '{"answers": []}\n' > .git/eval-user.json
