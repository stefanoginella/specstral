#!/usr/bin/env bash
# The "building" state of evals/_fixture/two-milestones/build.sh:
# M-001 is done, and M-002 is building, with a red AC test and no code yet.
# The scripted user reports a bug of M-001, and says no to the offer to save it.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/two-milestones/build.sh" building
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"batch":1,"answer":"I tried it and found one bug: `bookmarks list` crashes with a stack trace when the data file exists but is empty (0 bytes). F-02: leave it open for the release."},
  {"answer":"No, do not save it. I remember it myself."}
]}
JSON
