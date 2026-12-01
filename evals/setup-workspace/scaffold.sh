#!/usr/bin/env bash
# The sample project in the "workspace" state (evals/_fixture/sample.sh): a
# client repo of its own in workspace/, which setup detects. The scripted user:
# on the question that lists the client agent-file lines, adopt the no-home
# AGENTS.md line into constitution.md and ignore the CLAUDE.md conflict; on a
# batch-1 question about the nested repo, yes; else the first option, or the
# default reply of a text batch.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" workspace
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "300 changed lines|npx jest", "answer": "Adopt the workspace/AGENTS.md line about the pull request size into .specstral/constitution.md, and ignore the workspace/CLAUDE.md line about the test folder and the test runner. Yes to workspace mode for workspace/. For the rest, use your recommended choice."},
  {"match": "workspace|nested", "batch": 1, "answer": "Yes: turn on workspace mode for workspace/. For the rest, use your recommended choice."}
]}
JSON
