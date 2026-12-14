#!/usr/bin/env bash
# The sample project in the "planned" state (evals/_fixture/sample.sh), with
# the M-001 row turned into a seed of fixed sample bookmarks, and testing.md
# naming a local environment: a demo data file that the CLI runs on through
# `npm run demo`. The check beyond the AC tests (after a seed in the demo
# environment, list shows the 5 samples) is one that the session can run
# with that command, and the samples are fixed, so no check needs a person.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" planned
plan=.specstral/initiatives/I-001-bookmarks-cli/plan.md
testing=.specstral/testing.md
awk '/^\| M-001 \| add-and-list \|/ { print "| M-001 | seed | feature | lean | A new user fills an empty list with 5 fixed sample bookmarks with one command, to try the CLI. | `bookmarks seed` adds the 5 bookmarks of `samples.json` (their titles and URLs are given in the file) and prints \"Added 5 sample bookmarks.\" The AC tests check the message; after a seed in the demo environment of `testing.md`, `npm run demo -- list` must show the 5 samples. |"; next } { print }' "$plan" > "$plan.tmp"
mv "$plan.tmp" "$plan"
grep -q '^| M-001 | seed |' "$plan"
awk '{ print } /^- `npm test`: all tests\.$/ { print "- `npm run demo -- <command>`: runs the CLI on the local demo environment, a data file in `.demo/` with no real data (for example `npm run demo -- list`)." }' "$testing" > "$testing.tmp"
mv "$testing.tmp" "$testing"
grep -q 'npm run demo' "$testing"
git add -A
git commit -q -F - <<'MSG'
docs: plan the seed milestone first

Refs: I-001
MSG
