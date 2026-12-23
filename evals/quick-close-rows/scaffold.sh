#!/usr/bin/env bash
# The sample project in the "released" state (evals/_fixture/sample.sh), with
# backlog rows: B-001 and B-002 on main, and B-003 only on i-002-tags. Then
# Q-001 (list crashes on an empty data file) built and reviewed on
# q-001-empty-list, with only verify open, and a handoff file with six notes
# of the earlier session that no file holds yet: two suggestions (an option, a
# missing test with no bug), a proven problem that no row holds, and three
# that a row holds (B-001 with a new fact, B-002 with none, B-003). With the
# roadmap listing stand-in (evals/_fixture/roadmap-listing). The scripted user
# answers each question with its first option.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
fixture="$here/../_fixture"
specstral="$here/../../plugin/bin/specstral"
bash "$fixture/sample.sh" released
cat >> .specstral/roadmap.md <<'MD'

## Backlog

- B-001: `bookmarks list` prints a title with a line break over two lines, so one bookmark looks like two. (added 2026-11-20)
- B-002: `bookmarks list` prints a Node stack trace when the data file is not valid JSON. (added 2026-11-20)
MD
git add .specstral/roadmap.md
git commit -q -m "docs: add backlog rows"
bash "$fixture/initiative-roadmap/take-main.sh"
git switch -q i-002-tags
printf -- '- B-003: `bookmarks add` saves the same URL twice, so `bookmarks list` prints it two times. (added 2026-11-21)\n' >> .specstral/roadmap.md
git add .specstral/roadmap.md
git commit -q -m "docs: add a backlog row" -m "Refs: I-002"
git switch -q main

quick=.specstral/quick/Q-001-empty-list.md
git switch -q -c q-001-empty-list
mkdir -p .specstral/quick
cp "$fixture/quick-done/$quick" "$quick"
"$specstral" set Q-001 defined --approve >/dev/null
git add -A
git commit -q -m "docs: define list on an empty data file" -m "Refs: Q-001"
"$specstral" set Q-001 building >/dev/null
cp -R "$fixture/quick-done/test" .
git add test
git commit -q -m "test(cli): reproduce the empty data file crash" -m "Refs: Q-001"
"$specstral" set Q-001 building --ac-tests >/dev/null
ac_commit="$(git rev-parse --short HEAD)"
cp "$fixture/quick-done/src/store.ts" src/store.ts
git add src
git commit -q -m "fix(cli): list an empty data file as no bookmarks" -m "Refs: Q-001.AC-01"
sed -e "s/{{ac_commit}}/$ac_commit/" -e 's/^- \[x\] verify$/- [ ] verify/' "$fixture/quick-done/record.md" >> "$quick"
git add -A
git commit -q -m "docs: record the empty list review" -m "Refs: Q-001"

file=.specstral/.local/handoff/2026-11-24-1000-q-001.md
mkdir -p "$(dirname "$file")"
cat > "$file" <<MD
/specstral:quick Q-001 $file

Continue Q-001 (lean) on branch q-001-empty-list. AC-01 and the review are closed (the reviewer returned no findings); verify is open.

Notes of the earlier session and its agents, on code outside Q-001. No file holds them yet:

1. The implementer: a \`bookmarks list --json\` option would be handy for scripts.
2. The reviewer: no test covers \`bookmarks add\` with an emoji in the title. It ran the command, and the title is saved and listed correctly.
3. The session ran \`bookmarks add https://a.example Team wiki\`, exit 0, then \`bookmarks list\`: it prints \`https://a.example Team\`. A title of several words without quotes loses every word after the first, with no message (src/cli.ts:11, \`const [url, title] = args;\`).
4. The session ran \`bookmarks list\` with a title that holds a line break: the bookmark takes two lines. It also ran it with a carriage return in the title: the rest of the title then overwrites the URL in the terminal.
5. The session ran \`bookmarks list\` with a data file that is not valid JSON: it prints a Node stack trace.
6. The session ran \`bookmarks add https://a.example\` two times: \`bookmarks list\` prints the URL two times. With another title in the second run, it shows two titles for one URL.

Next: verify, then the close.

When this work is done, after the close commit, delete this file: rm $file
MD
bash "$fixture/roadmap-listing/install.sh"
printf '{"answers": []}\n' > .git/eval-user.json
