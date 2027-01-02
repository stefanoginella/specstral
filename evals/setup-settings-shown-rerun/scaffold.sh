#!/usr/bin/env bash
# The sample project in the "setup" state (evals/_fixture/sample.sh), then one
# more commit: default_rigor and three agents roles set to values that differ
# from the template (default_rigor strict, lean opus high, strict_deep opus
# xhigh, mechanical sonnet low), so batch 1 must show the current values, not
# the template defaults. A setup rerun with no settings text. An empty batch
# log, so the log grader reads a file also when no question comes. The
# scripted user: the first option of each question.
# config.yaml has the review_lead role, so no value is missing.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" setup
bash "$(dirname "$0")/../_fixture/review-lead/role.sh" 'opus high'
cfg=.specstral/config.yaml
sed -i.bak -e 's/^default_rigor: lean$/default_rigor: strict/' \
  -e 's/^  lean: opus medium$/  lean: opus high/' \
  -e 's/^  strict_deep: opus high$/  strict_deep: opus xhigh/' \
  -e 's/^  mechanical: sonnet medium$/  mechanical: sonnet low/' "$cfg"
rm -f "$cfg.bak"
git add -A
git commit -q -m "chore: set the rigor and the agent models"
echo '{"answers": []}' > .git/eval-user.json
: > .git/eval-user.jsonl
