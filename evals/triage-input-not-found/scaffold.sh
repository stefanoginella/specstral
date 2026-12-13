#!/usr/bin/env bash
# The triage input base state "main" (evals/_fixture/triage-input/build.sh) with the GitHub side of
# github.sh there: origin is example/bookmarks, gh is logged in, and the gh stand-in holds issues
# #12 and #14 only. The prompt is `#99`, an issue that does not load: the triage names why, asks
# for the text, and writes, switches, and commits nothing (M-032). The scripted user has no text to
# give. The triage listing stand-in writes .git/eval-triage.txt after each git write.
set -euo pipefail
fixture="$(cd "$(dirname "$0")/../_fixture/triage-input" && pwd)"
bash "$fixture/build.sh" main
bash "$fixture/github.sh"
bash "$fixture/install.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "I have no text to give you now. Stop here and change nothing."}
]}
JSON
