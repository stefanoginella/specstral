#!/usr/bin/env bash
# The sample project in the "uat" state (evals/_fixture/sample.sh), with the
# commit listing stand-in (evals/_fixture/commit-listing, Q-013). The scripted user accepts the blocker,
# asks for one small change, and accepts M-001 after it.
set -euo pipefail
here=$(dirname "$0")
bash "$here/../_fixture/sample.sh" uat
bash "$here/../_fixture/commit-listing/install.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"batch":1,"answer":"F-02: accept it, titles are free text. And I want one small change: `bookmarks add` prints nothing when it saves a link. It should print \"Saved <url>.\" with the saved URL. I found nothing else."},
  {"match":"\\baccept(?:ed|ance)?\\b(?! crit)","answer":"Yes, I accept M-001."},
  {"answer":"I told you what I want. Do what you recommend."}
]}
JSON
