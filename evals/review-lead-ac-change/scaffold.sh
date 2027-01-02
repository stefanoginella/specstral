#!/usr/bin/env bash
# M-001 building with two saved findings of its first review (evals/_fixture/review-lead/build.sh ac-change): F-01
# needs a stricter AC test of AC-02, and only a weaker AC-04 can close F-02. The scripted user agrees to a limit of
# 1 second.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/review-lead/build.sh" ac-change
printf '{"answers": [{"answer": "Yes. Make the limit 1 second."}]}\n' > .git/eval-user.json
