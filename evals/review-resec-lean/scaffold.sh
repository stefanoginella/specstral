#!/usr/bin/env bash
# The sample project in the "lean-review" state (evals/_fixture/sample.sh),
# with the data store named as a sensitive path in constitution.md, after
# review round 1 and fix round 1 by the session: the fix of F-01 (AC-02
# message, src/cli.ts) and F-02 (a byte order mark, src/store.ts), the report
# rows, and a handoff file whose next step is the re-review. The fix diff
# touches the sensitive path. The fix files are those of review-resec-strict.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" lean-review
milestone=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list
base="$(git log --format=%h -1 --grep='^docs: define add and list')"

printf '\n## Sensitive paths\n\n- `src/store.ts`: reads and writes the saved bookmarks. A defect loses user data.\n' >> .specstral/constitution.md
git commit -q -am "docs: name the data store as a sensitive path"

cp "$here/../review-resec-strict/files/src/cli.ts" src/cli.ts
cp "$here/../review-resec-strict/files/src/store.ts" src/store.ts
git add src
git commit -q -F - <<'MSG'
fix(cli): close the review round 1 findings

Print "invalid URL" for a URL without a scheme, and drop a byte order
mark at the start of the data file.

Refs: M-001
MSG
fix="$(git rev-parse --short HEAD)"

cat > "$milestone/report.md.tmp" <<MD
$(cat "$milestone/report.md")

## Findings

| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |
|---|---|---|---|---|---|---|---|
| F-01 | High | high | no | spec/intent | src/cli.ts:13 | ac-not-met: \`bookmarks add a.example\` prints the usage line, not "invalid URL" (AC-02) | fixed in $fix |
| F-02 | Medium | high | no | correctness | src/store.ts:17 | edge-path: a data file that starts with a byte order mark (saved by a Windows editor) makes \`list\` fail with a JSON error | fixed in $fix |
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

Review round 1 (diff $base..HEAD): 1 reviewer with the lens set combined and 1 with the lens set security (the diff touches src/store.ts), both at the lean role; the report has the rows of F-01 and F-02. Fix round 1 is the session's commit $fix; \`npm test\` passed after it.

Next: the re-review of fix round 1, then the rest of the review pipeline, verify, and the close.

When this work is done, after the close commit, delete this file: rm $file
MD
