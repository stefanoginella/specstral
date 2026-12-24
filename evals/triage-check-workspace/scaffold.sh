#!/usr/bin/env bash
# The sample project in the "adhoc-workspace" state (evals/_fixture/sample.sh: workspace mode is on, and
# the client repo has its branch feature-average checked out, with no remote, so its default branch is
# main). One more client commit on feature-average prints "No rows." for an export with no rows. The
# root's roadmap.md gets 3 rows about the client's code (M-044 F-20). In the code of the client's main:
#   B-001 is done
#   B-002 is open; only feature-average closes it
#   B-003 is open, on both branches
# Two listing stand-ins run after each root write: the triage one writes .git/eval-triage.txt, and the
# client one of the workspace states .git/eval-client.txt. The scripted user says yes.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" adhoc-workspace
gitdir="$(git rev-parse --absolute-git-dir)"

cat > workspace/src/cli.ts <<'TS'
#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { average, format, total } from './tally.ts';

const args = process.argv.slice(2);
const file = args.find((arg) => !arg.startsWith('--'));
if (file === undefined) {
  console.error('usage: tally <file.csv> [--average]');
  process.exit(2);
}
const csv = readFileSync(file, 'utf8');
const rows = csv.split('\n').slice(1).filter((line) => line.trim() !== '');
if (rows.length === 0) console.log('No rows.');
else console.log(format(args.includes('--average') ? average(csv) : total(csv)));
TS
git -C workspace add src/cli.ts
git -C workspace commit -q -m "feat: print a line for an export with no rows"

cat > .specstral/roadmap.md <<'MD'
# Roadmap

## Backlog

- B-001: `tally` adds up an amount that is not in whole cents, such as `12.50`; it should stop with an error that names the line. (added 2026-07-01)
- B-002: `tally` prints `0.00` for an export with no rows; it should print "No rows." (added 2026-07-02)
- B-003: `tally --month 2026-01 expenses.csv` sums only the rows of that month. (added 2026-07-03)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add my ideas to the roadmap"

mv "$gitdir/eval-pre-commit" "$gitdir/eval-client-listing"
bash "$here/../_fixture/triage-input/install.sh"
mv "$gitdir/eval-pre-commit" "$gitdir/eval-triage-listing"
cat > "$gitdir/eval-pre-commit" <<'SH'
#!/bin/sh
# Runs the two listing stand-ins of this case; it prints nothing and never stops the commit.
gitdir=$(git rev-parse --absolute-git-dir) || exit 0
"$gitdir/eval-client-listing"
"$gitdir/eval-triage-listing"
exit 0
SH
chmod 755 "$gitdir/eval-pre-commit"
cat > "$gitdir/eval-user.json" <<'JSON'
{"answers": [
  {"answer": "Yes, apply this proposal and commit it."}
]}
JSON
# No client listing of the scaffold: its grader reads one that the run wrote.
rm -f "$gitdir/eval-client.txt"
