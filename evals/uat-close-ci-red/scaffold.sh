#!/usr/bin/env bash
# evals/_fixture/skip-marker/build.sh uat-red: M-001 ready for uat with the open blockers F-02 and
# F-03 (CI is red on windows-latest), a GitHub remote, and a red CI run on the pushed head. The
# scripted user accepts both blockers and M-001 in each reply.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/skip-marker/build.sh" uat-red
cat > "$(git rev-parse --absolute-git-dir)/eval-user.json" <<'JSON'
{"answers": [
  {"answer": "Accept F-02: titles are free text. Accept F-03: Windows is not supported yet. Yes, I accept M-001."}
]}
JSON
