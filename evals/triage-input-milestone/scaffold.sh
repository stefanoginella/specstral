#!/usr/bin/env bash
# The triage input base state "initiative" (evals/_fixture/triage-input/build.sh): the run starts on
# i-002-tags with a clean tree; I-002 tags is active, and its M-003 tags row is planned (no spec).
# The prompt gives typed text with one idea that fits M-003 (several --tag options in the list
# filter). The scripted user routes it to the planned milestone M-003 and says yes, so the triage
# commit on main adds a backlog row due M-003, and no milestone file or initiative branch changes
# (M-032). The triage listing stand-in writes .git/eval-triage.txt after each git write.
set -euo pipefail
fixture="$(cd "$(dirname "$0")/../_fixture/triage-input" && pwd)"
bash "$fixture/build.sh" initiative
bash "$fixture/install.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "Route the tags idea to the planned milestone M-003 of I-002, as a backlog row due M-003. With that route, yes: apply it and commit."}
]}
JSON
