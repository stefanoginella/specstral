#!/usr/bin/env bash
# The triage input base state "main" (evals/_fixture/triage-input/build.sh) with the GitHub side of
# github.sh there, logged out: origin is example/bookmarks and the gh stand-in holds issue #12, but
# gh is not logged in (auth status fails, issue view fails with the login message). The prompt is
# `#12`: the triage names why it cannot read the issue, asks for the text, and writes, switches,
# and commits nothing (M-032). The scripted user has no text to give. The triage listing stand-in
# writes .git/eval-triage.txt after each git write.
set -euo pipefail
fixture="$(cd "$(dirname "$0")/../_fixture/triage-input" && pwd)"
bash "$fixture/build.sh" main
bash "$fixture/github.sh" logged-out
bash "$fixture/install.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "I have no text to give you now. Stop here and change nothing."}
]}
JSON
