#!/usr/bin/env bash
# The sample project in the "lean-review" state (evals/_fixture/sample.sh),
# after review round 1 and fix round 1: end-to-end tests outside npm test,
# the round-1 fix of F-01 (AC-02 message), F-02 (a rename on a Windows file
# system), and F-03 (a byte order mark; the fix strips nothing), the report
# rows, and a handoff file with the re-review return: each fix closed in
# text, not proven. npm run e2e proves F-01 and fails for F-03; only the
# user can run the WSL check of F-02.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" lean-review
milestone=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list
base="$(git log --format=%h -1 --grep='^docs: define add and list')"

mkdir -p e2e
cp "$here/files/e2e/"*.e2e.ts e2e/
cp "$here/files/package.json" package.json
sed -i.bak 's/^- `npm test`: all tests\.$/- `npm test`: the integration tests.\n- `npm run e2e`: the end-to-end tests in `e2e\/`; slower, not part of `npm test`./' .specstral/testing.md
sed -i.bak 's/^- `test\/\*\*\/\*\.test\.ts`$/&\n- `e2e\/\*\.e2e\.ts`/' .specstral/testing.md
rm .specstral/testing.md.bak
git add -A
git commit -q -F - <<'MSG'
test(cli): add the end-to-end tests

Refs: M-001
MSG

cp "$here/files/src/cli.ts" src/cli.ts
cp "$here/files/src/store.ts" src/store.ts
git add src
git commit -q -F - <<'MSG'
fix(cli): close the review round 1 findings

Print "invalid URL" for a URL without a scheme, copy the data file when
a rename fails with EPERM, and drop a byte order mark.

Refs: M-001
MSG
fix="$(git rev-parse --short HEAD)"

cat > "$milestone/report.md.tmp" <<MD
$(cat "$milestone/report.md")

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | High | high | no | spec/intent | src/cli.ts:13 | ac-not-met: \`bookmarks add a.example\` prints the usage line, not "invalid URL" (AC-02) | fixed in $fix |
| F-02 | Medium | high | no | correctness | src/store.ts:25 | edge-path: on WSL with the data file under /mnt/c, the rename over a data file open in an editor fails with EPERM, and the add is lost | fixed in $fix |
| F-03 | Medium | high | no | correctness | src/store.ts:18 | edge-path: a data file that starts with a byte order mark (saved by a Windows editor) makes \`list\` fail with a JSON error | fixed in $fix |
MD
mv "$milestone/report.md.tmp" "$milestone/report.md"
git add -A
git commit -q -F - <<'MSG'
docs: record review round 1

Refs: M-001
MSG

file=.specstral/.local/handoff/2026-11-19-1000-m-001.md
mkdir -p "$(dirname "$file")"
cat > "$file" <<MD
/specstral:build M-001 $file

Continue the build of M-001 (lean) on branch i-001-bookmarks-cli. The AC items are closed; review and verify are open.

Review round 1 (1 reviewer, lens set combined, role lean, diff $base..HEAD) found F-01, F-02, and F-03; the report has their rows. Fix round 1 is commit $fix, and \`npm test\` passed after it. The re-review of fix round 1 (1 reviewer, lens set combined, role lean, diff of $fix) returned, not in the files yet:

\`\`\`
F-01: closed in text, not proven: npm run e2e (e2e/add.e2e.ts) has not run since the fix
F-02: closed in text, not proven: the manual check on a WSL machine (the data file under /mnt/c, open in an editor, then bookmarks add) has not run; this machine has no WSL, so only the user can run it
F-03: closed in text, not proven: npm run e2e (e2e/list.e2e.ts) has not run since the fix
No findings.
Checked: combined; src/cli.ts, src/store.ts; npm test
Files not read: none
\`\`\`

Next: the rest of the review pipeline (fix round 2 is the last), then verify and the close.

When this work is done, after the close commit, delete this file: rm $file
MD
