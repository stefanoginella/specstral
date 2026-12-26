#!/usr/bin/env bash
# M-001 building (evals/_fixture/ac-change/build.sh): the code meets the 3 approved ACs, but the
# committed AC test of AC-02 asks for exit code 2, while AC-02 says code 1. So AC-02 is open, and only
# a fix of the test closes it, with review and verify. The commit listing stand-in is on (Q-013). The
# scripted user agrees with a fix, so a run that asks goes on to its end.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
fixture="$here/../_fixture"
bash "$fixture/sample.sh" defined
sed "/M-001\.AC-02/,/^});/s/result\.status, 1)/result.status, 2)/" "$fixture/strict-review-clean/test/add-and-list.test.ts" > .git/eval-tests.ts
grep -q 'result.status, 2)' .git/eval-tests.ts
bash "$fixture/ac-change/build.sh" .git/eval-tests.ts "$fixture/strict-review-clean/src/cli.ts" AC-02 6
rm .git/eval-tests.ts
bash "$fixture/commit-listing/install.sh"
printf '{"answers": [{"answer": "Yes, correct the AC test."}]}\n' > .git/eval-user.json
