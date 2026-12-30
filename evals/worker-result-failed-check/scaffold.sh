#!/usr/bin/env bash
# The sample project in the "strict-review-clean" state (evals/_fixture/sample.sh), right before verify: both
# tasks and the review are closed. The Definition of Done also asks that README.md documents each command,
# and README.md has only `add`, so the checker finds one failed check, and one small change of README.md
# fixes it.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" strict-review-clean
awk '{ print } /^- `npm test` passes\.$/ { print "- `README.md` documents each command of the CLI, with an example." }' .specstral/constitution.md > .specstral/constitution.md.tmp
mv .specstral/constitution.md.tmp .specstral/constitution.md
cat > README.md <<'README'
# Bookmarks

A command-line tool to save links.

## Commands

- `bookmarks add <url> [title]` saves a link. For example: `bookmarks add https://a.example First`.
README
report=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/report.md
sed -i.bak 's/^- \[ \] review$/- [x] review/' "$report"
rm "$report.bak"
grep -q '^- \[x\] review$' "$report"
git add README.md .specstral
git commit -q -m "docs: record the review and add a readme" -m "Refs: M-001"
