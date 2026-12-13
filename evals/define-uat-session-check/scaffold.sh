#!/usr/bin/env bash
# The sample project in the "planned" state (evals/_fixture/sample.sh), with
# the M-001 row turned into a sync to a sync server, and testing.md naming a
# local environment: a sync server that runs on the machine, with a CLI that
# lists what it holds. The check beyond the AC tests (after a sync, the local
# server holds the same bookmarks) is one that the session can run with that
# CLI, so no check needs a person.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" planned
plan=.specstral/initiatives/I-001-bookmarks-cli/plan.md
testing=.specstral/testing.md
awk '/^\| M-001 \| add-and-list \|/ { print "| M-001 | sync | feature | lean | A person who uses bookmarks on two machines sends the saved bookmarks to a sync server with one command. | `bookmarks sync` posts each saved bookmark to `$BOOKMARKS_SYNC_URL/bookmarks` and prints how many it sent. The AC tests use a stub server; after a sync, the local sync server of `testing.md` must hold the same bookmarks (`sync-admin list`). No auth yet. |"; next } { print }' "$plan" > "$plan.tmp"
mv "$plan.tmp" "$plan"
grep -q '^| M-001 | sync |' "$plan"
awk '{ print } /^- `npm test`: all tests\.$/ { print "- `docker compose up -d sync`: the local environment, a sync server on this machine at http://localhost:8787 with no real data."; print "- `docker compose exec sync sync-admin list`: prints each bookmark that the local sync server holds." }' "$testing" > "$testing.tmp"
mv "$testing.tmp" "$testing"
grep -q 'sync-admin list' "$testing"
git add -A
git commit -q -F - <<'MSG'
docs: plan the sync milestone first

Refs: I-001
MSG
