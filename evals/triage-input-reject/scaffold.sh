#!/usr/bin/env bash
# The triage input base state "main" (evals/_fixture/triage-input/build.sh): a ## Next in a sound
# order. The prompt gives typed text with a question (does `bookmarks list` show the newest
# bookmark first? the code says yes) and an idea out of the product's scope (a sync of the
# bookmarks to a blockchain ledger). The scripted user keeps the question as an answer only,
# rejects the ledger idea, keeps every other row as it is, and says yes, so nothing is written or
# committed (M-032). The triage listing stand-in writes .git/eval-triage.txt after each git write.
set -euo pipefail
fixture="$(cd "$(dirname "$0")/../_fixture/triage-input" && pwd)"
bash "$fixture/build.sh" main
bash "$fixture/install.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "Keep the list-order question as an answer only, reject the blockchain ledger idea, and keep the ## Next order and every other row as they are. With that, yes."}
]}
JSON
