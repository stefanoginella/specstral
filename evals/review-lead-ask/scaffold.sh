#!/usr/bin/env bash
# M-001 building with three saved findings of its first review (evals/_fixture/review-lead/build.sh ask): F-01 and
# F-02 need no answer, and the fix of F-03 needs a stored format that no project file decides. The scripted user
# picks one.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/review-lead/build.sh" ask
printf '{"answers": [{"answer": "Store the date in a new field addedAt, as an ISO text. A bookmark without it prints no date."}]}\n' > .git/eval-user.json
