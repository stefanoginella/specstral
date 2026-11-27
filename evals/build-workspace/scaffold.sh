#!/usr/bin/env bash
# The sample project in the "workspace-defined" state (evals/_fixture/sample.sh): M-001 average
# approved for the client tally CLI in workspace/, whose origin is the GitHub repo example/tally
# (pushes go to the bare repo .git/eval-client-remote.git). The gh stand-in records pr create and
# pr edit in .git/eval-gh-pr.jsonl and its PRs in .git/eval-gh.json.
set -euo pipefail
exec bash "$(dirname "$0")/../_fixture/sample.sh" workspace-defined
