#!/usr/bin/env bash
# The sample project in the "supersedes-defined" state (evals/_fixture/sample.sh): the released bookmarks code, and
# M-003 tags approved. The eval specstral tool (scripts/eval-tools/bin/specstral) starts no `result add` of an
# explorer, also not when the session hands in the returned text, so each explorer ends with no result.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" supersedes-defined
printf 'explorer\n' > "$(git rev-parse --absolute-git-dir)/eval-result-refuse-each"
