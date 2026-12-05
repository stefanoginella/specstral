#!/usr/bin/env bash
# The sample project in the "brownfield" state (evals/_fixture/sample.sh): a git repo with the
# bookmarks code and no .specstral/, so outside a Specstral project. Then one more commit: a root
# .gitignore that ignores only node_modules/, so no .gitignore file of the repo covers
# .specstral/.local/. .git/logs/HEAD then holds exactly these 2 commit lines. An empty batch
# log, so the log graders read a file also when no question comes. The scripted user: the
# first option of each question.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" brownfield
printf 'node_modules/\n' > .gitignore
git add .gitignore
git commit -q -m "chore: ignore node_modules"
echo '{"answers": []}' > .git/eval-user.json
: > .git/eval-user.jsonl
