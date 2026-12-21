#!/usr/bin/env bash
# The triage input base state "main" (evals/_fixture/triage-input/build.sh): a ## Next in a sound
# order. The scaffold removes the sample project's .specstral/vision.md in a commit on main, so the
# project has no vision file. The prompt gives no input. The scripted user says no, so nothing is
# written or committed (Q-035). The triage listing stand-in writes .git/eval-triage.txt after each
# git write.
set -euo pipefail
fixture="$(cd "$(dirname "$0")/../_fixture/triage-input" && pwd)"
bash "$fixture/build.sh" main
git rm -q .specstral/vision.md
git commit -q -m "docs: remove the vision"
bash "$fixture/install.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "No. Write nothing and commit nothing."}
]}
JSON
