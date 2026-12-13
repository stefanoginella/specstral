#!/usr/bin/env bash
# The triage input base state "main" (evals/_fixture/triage-input/build.sh) with the GitHub side of
# github.sh there: origin is example/bookmarks, and the gh stand-in holds issue #12 with three
# requests (a list limit, a remove command, the Node version in the help text). The prompt is
# `#12`; the scripted user says yes (M-032). The triage listing stand-in writes
# .git/eval-triage.txt after each git write.
set -euo pipefail
fixture="$(cd "$(dirname "$0")/../_fixture/triage-input" && pwd)"
bash "$fixture/build.sh" main
bash "$fixture/github.sh"
bash "$fixture/install.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "Yes, apply this proposal and commit it."}
]}
JSON
