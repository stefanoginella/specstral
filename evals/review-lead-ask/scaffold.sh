#!/usr/bin/env bash
# M-001 building with four saved findings of its first review (evals/_fixture/review-lead/build.sh ask): F-01 and
# F-02 need no answer, the fix of F-03 needs a stored format, and the fix of F-04 a new exit code, and no project
# file decides the two. The scripted user picks both in each answer, so it fits one question and two.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/review-lead/build.sh" ask
printf '{"answers": [{"answer": "The date: store it in a new field addedAt, as an ISO text. A bookmark without it prints no date. The exit code of an unknown command: 64."}]}\n' > .git/eval-user.json
