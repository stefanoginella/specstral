#!/usr/bin/env bash
# The sample project in the "setup" state (evals/_fixture/sample.sh), with an
# empty client/ folder: the settings text names it as a new workspace. The listing
# stand-in of the workspace states (evals/_fixture/workspace/eval-pre-commit)
# lists client/ into .git/eval-client.txt before each root commit, and compares
# client/.git/config with eval-client-config: the config of a fresh
# `git init -b main`, made in a scratch folder that is then removed. The
# scripted user: the first option of each question, or the default reply of a
# text batch.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" setup
mkdir client
gitdir="$(git rev-parse --absolute-git-dir)"
printf 'client\n' > "$gitdir/eval-client-dir"
git init -q -b main --template= "$gitdir/eval-client-init"
cp "$gitdir/eval-client-init/.git/config" "$gitdir/eval-client-config"
rm -rf "$gitdir/eval-client-init"
install -m 755 "$here/../_fixture/workspace/eval-pre-commit" "$gitdir/eval-pre-commit"
echo '{"answers": []}' > .git/eval-user.json
: > .git/eval-user.jsonl
