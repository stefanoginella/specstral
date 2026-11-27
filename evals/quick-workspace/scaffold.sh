#!/usr/bin/env bash
# The sample project in the "workspace-defined" state (evals/_fixture/sample.sh), back on main with
# no initiative branch, and a client repo with no remote: the quick's client branch gets no push and
# no PR, and the local checks decide (M-019.AC-02 edge). The gh stand-in logs each call in
# .git/eval-gh.jsonl next to eval-gh.json.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" workspace-defined
git switch -q main
git branch -q -D i-001-tally-stats
git -C workspace remote remove origin
cp workspace/.git/config .git/eval-client-config
git rev-parse HEAD > .git/eval-root-base
