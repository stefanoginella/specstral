#!/usr/bin/env bash
# evals/_fixture/skip-marker/build.sh uat-clean: M-001 ready for uat with no open blocker, a GitHub
# remote, and a pushed head that is the close commit of build with the skip marker, so it has no CI
# run; CI passed on the commit before it, the head of an earlier push. The scripted user accepts M-001
# in each reply.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/skip-marker/build.sh" uat-clean
cat > "$(git rev-parse --absolute-git-dir)/eval-user.json" <<'JSON'
{"answers": [
  {"answer": "Yes, I accept M-001."}
]}
JSON
