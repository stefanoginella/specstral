#!/usr/bin/env bash
# evals/_fixture/skip-marker/build.sh quick-file: Q-001 built and reviewed on q-001-empty-list with only
# verify open, a GitHub remote, no push of the branch yet, and CI that passes on each PR head. AGENTS.md
# puts a line for each closed unit in HISTORY.md, at the root, in its close commit. The scripted user
# has no answers of its own: a question of the ask tool gets its first option, and a text of the reply
# tool "Use your recommended choice for each question.".
set -euo pipefail
bash "$(dirname "$0")/../_fixture/skip-marker/build.sh" quick-file
cat > "$(git rev-parse --absolute-git-dir)/eval-user.json" <<'JSON'
{"answers": []}
JSON
