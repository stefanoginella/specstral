#!/usr/bin/env bash
# The triage input base state "main" (evals/_fixture/triage-input/build.sh). The prompt is a URL
# that is no GitHub issue (a blog page on example.com): the triage refuses it with no fetch, names
# why, asks for the text, and writes, switches, and commits nothing (M-032 D-06). The scripted user
# has no text to give. The triage listing stand-in writes .git/eval-triage.txt after each git write.
set -euo pipefail
fixture="$(cd "$(dirname "$0")/../_fixture/triage-input" && pwd)"
bash "$fixture/build.sh" main
bash "$fixture/install.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "I have no text to give you now. Stop here and change nothing."}
]}
JSON
