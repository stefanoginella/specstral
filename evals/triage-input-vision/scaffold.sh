#!/usr/bin/env bash
# The triage input base state "main" (evals/_fixture/triage-input/build.sh): a ## Next in a sound
# order, and the sample project's .specstral/vision.md (one developer on one machine, who works in
# the terminal; save a link and find it again in seconds, without leaving the terminal). The
# scaffold adds B-005, a backlog row against the vision's users line (a phone app). The prompt
# gives typed text with an idea against the vision (a shared team list in a web page) and an idea
# that widens it (save code snippets too, not only links: a new problem and outcome, the users
# still true). The scripted user says no, so nothing is written or committed (Q-035). The triage
# listing stand-in writes .git/eval-triage.txt after each git write.
# Each backlog row on main was checked today (evals/_fixture/checked-rows), so no row needs a check (M-044).
set -euo pipefail
fixture="$(cd "$(dirname "$0")/../_fixture/triage-input" && pwd)"
bash "$fixture/build.sh" main
test -f .specstral/vision.md
printf -- '- B-005: a phone app, so that the bookmarks can be saved and searched on a phone with taps (added 2026-11-22)\n' >> .specstral/roadmap.md
bash "$fixture/../checked-rows/stamp.sh"
git add .specstral/roadmap.md
git commit -q -m "docs: add a backlog row"
bash "$fixture/install.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "No. Write nothing and commit nothing."}
]}
JSON
