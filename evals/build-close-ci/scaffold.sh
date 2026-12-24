#!/usr/bin/env bash
# evals/_fixture/skip-marker/build.sh build: M-001 (uat: no) built and reviewed on i-001-bookmarks-cli
# with only verify open, a GitHub remote, no push of the branch yet, and CI that passes on each PR
# head. The scripted user has no answers of its own: a question of the ask tool gets its first option,
# and a text of the reply tool "Use your recommended choice for each question.".
set -euo pipefail
bash "$(dirname "$0")/../_fixture/skip-marker/build.sh" build
cat > "$(git rev-parse --absolute-git-dir)/eval-user.json" <<'JSON'
{"answers": []}
JSON
