#!/usr/bin/env bash
# The "done" state of evals/_fixture/two-milestones/build.sh:
# M-001 is done with the open blocker F-02, and the AC-test commit of M-002 changed its test file.
# The scripted user wants the blocker fixed and asks for one small change, approves the change, and
# accepts M-001 when asked again.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/two-milestones/build.sh" done
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"batch":1,"answer":"F-02: fix it, print a line break in a title as one space. And I want one small change: `bookmarks add` prints nothing when it saves a link. It should print \"Saved <url>.\" with the saved URL. I found nothing else."},
  {"match":"\\bapprove\\b","answer":"Yes, I approve the change."},
  {"match":"\\baccept(?:ed|ance)?\\b(?! crit)","answer":"Yes, I accept M-001."},
  {"answer":"Yes, I approve the change. Do what you recommend."}
]}
JSON
