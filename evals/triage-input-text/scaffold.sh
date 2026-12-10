#!/usr/bin/env bash
# The triage input base state "no-roadmap" (evals/_fixture/triage-input/build.sh): the sample
# project on main with no roadmap.md and no initiative branch. The prompt gives typed text with two
# ideas (the save date in the list; an HTML export). The scripted user changes the routes in words
# (the save-date idea a Quick: row first in ## Next, the export idea a backlog row only) and says
# yes with them, so the one triage commit creates roadmap.md with both backlog rows (M-032). The
# triage listing stand-in writes .git/eval-triage.txt after each git write.
set -euo pipefail
fixture="$(cd "$(dirname "$0")/../_fixture/triage-input" && pwd)"
bash "$fixture/build.sh" no-roadmap
bash "$fixture/install.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "Route the save-date idea as a Quick: row, first in ## Next, and the HTML export idea as a backlog row only, in no ## Next row. With those routes, yes: apply it and commit."}
]}
JSON
