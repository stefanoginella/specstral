#!/usr/bin/env bash
# The "done" state of evals/_fixture/two-milestones/build.sh:
# M-001 is done with the open blocker F-02, and M-002.AC-01 supersedes M-001.AC-03.
# The scripted user reports nothing.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/two-milestones/build.sh" done
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer":"I tried all of it and found nothing to report. Leave F-02 open: I decide it at the release."}
]}
JSON
