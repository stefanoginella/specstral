#!/usr/bin/env bash
# The sample project in the "setup" state (evals/_fixture/sample.sh), then one
# more commit: config.yaml values that differ from the template (version_scheme
# none, lean opus high, strict_deep opus xhigh), and an AGENTS.md with a stale
# managed block and a line outside it that the block repeats. An empty batch
# log, so the log graders read a file also when no question comes. The
# scripted user: the first option of each question.
# config.yaml has the review_lead role, so no value is missing.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" setup
bash "$(dirname "$0")/../_fixture/review-lead/role.sh" 'opus high'
cfg=.specstral/config.yaml
sed -i.bak -e 's/^version_scheme: semver$/version_scheme: none/' \
  -e 's/^  lean: opus medium$/  lean: opus high/' \
  -e 's/^  strict_deep: opus high$/  strict_deep: opus xhigh/' "$cfg"
rm -f "$cfg.bak"
cat > AGENTS.md <<'MD'
# Agent instructions

- Never use `--no-verify` when you commit.

<!-- specstral:start -->
## Specstral

This project uses Specstral. Run `specstral status` to see the next command.
<!-- specstral:end -->
MD
git add -A
git commit -q -m "chore: set the version scheme and the agent models"
echo '{"answers": []}' > .git/eval-user.json
: > .git/eval-user.jsonl
