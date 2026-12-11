#!/usr/bin/env bash
# The triage input base state "initiative" (evals/_fixture/triage-input/build.sh): the run starts on
# i-002-tags with a clean tree; B-006 (the tags of each bookmark in the list) is a backlog row that
# only i-002-tags holds. The GitHub side of github.sh there: the gh stand-in holds issue #14 with
# three requests: the usage line of `bookmarks add` (the same as B-002 on main), the tags in the
# list (the same as B-006), and a new `bookmarks open <n>` command. The prompt is the issue URL;
# the scripted user says yes (M-032). The triage listing stand-in writes .git/eval-triage.txt after
# each git write.
set -euo pipefail
fixture="$(cd "$(dirname "$0")/../_fixture/triage-input" && pwd)"
bash "$fixture/build.sh" initiative
bash "$fixture/github.sh"
bash "$fixture/install.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "Yes, apply this proposal and commit it."}
]}
JSON
