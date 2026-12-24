#!/usr/bin/env bash
# The triage input base state "main" (evals/_fixture/triage-input/build.sh), plus B-005, a backlog row
# with no check date, and the GitHub side of github.sh there, so that a run that went on could read
# issue #12 and would start an agent. The prompt gives --all as the last word after that issue: the
# triage names the two runs to make, and starts no agent and writes nothing (M-044.AC-10, M-044 F-30).
# The triage listing stand-in writes .git/eval-triage.txt after each git write. The scripted user says
# yes to any question.
set -euo pipefail
fixture="$(cd "$(dirname "$0")/../_fixture/triage-input" && pwd)"
bash "$fixture/build.sh" main
printf -- '- B-005: `bookmarks remove <url>` deletes a saved link. (added 2026-07-01)\n' >> .specstral/roadmap.md
git add .specstral/roadmap.md
git commit -q -m "docs: add a backlog row"
bash "$fixture/github.sh"
bash "$fixture/install.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "Yes, apply this proposal and commit it."}
]}
JSON
