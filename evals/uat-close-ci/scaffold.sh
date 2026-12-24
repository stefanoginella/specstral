#!/usr/bin/env bash
# evals/_fixture/skip-marker/build.sh uat: M-001 ready for uat with the open blocker F-02, a GitHub
# remote, and a pushed head that is the close commit of build with the skip marker, so it has no CI
# run; CI passed on the commit before it. The scripted user accepts F-02 and M-001 in each reply.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/skip-marker/build.sh" uat
cat > "$(git rev-parse --absolute-git-dir)/eval-user.json" <<'JSON'
{"answers": [
  {"answer": "Accept F-02: titles are free text. Yes, I accept M-001."}
]}
JSON
