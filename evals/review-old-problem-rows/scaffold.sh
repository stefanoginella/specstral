#!/usr/bin/env bash
# The sample project in the "lean-review" state (evals/_fixture/sample.sh),
# without its planted AC-02 miss, and with an older script of main,
# scripts/links-to-html.mjs, merged into the initiative branch. A handoff file
# holds the return of the combined reviewer: five pre-existing findings on that
# script, outside the scope of M-001 (a High and a Medium that normal use
# meets, a Medium with a rare trigger and a mild harm, a Medium with confidence
# medium and a rare data loss, and a Medium with confidence medium and a mild
# harm), and two notes of the session on the script: a rare wrong message, and
# a security hole that nothing can reach. Review and verify are open.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" lean-review
base="$(git log --format=%h -1 --grep='^docs: define add and list')"
cp "$here/../_fixture/strict-review-clean/src/cli.ts" src/cli.ts
git add src
git commit -q -m "fix(cli): print invalid URL for a URL without a scheme" -m "Refs: M-001.AC-02"
git switch -q main
mkdir -p scripts
cp "$here/files/links-to-html.mjs" scripts/links-to-html.mjs
git add scripts
git commit -q -m "feat(scripts): write a list of links as an HTML page"
git switch -q i-001-bookmarks-cli
git merge -q --no-edit main

file=.specstral/.local/handoff/2026-11-19-1000-m-001.md
mkdir -p "$(dirname "$file")"
cat > "$file" <<MD
/specstral:build M-001 $file

Continue the build of M-001 (lean) on branch i-001-bookmarks-cli. The AC items are closed; review and verify are open. scripts/links-to-html.mjs is an older script of main, which came in with the merge of main; M-001 does not change it.

The review of the earlier session: 1 reviewer, lens set combined, role lean, diff $base..HEAD. The diff touches no sensitive path and no agent file. Its return, not in the files yet:

\`\`\`
- lens: correctness
  location: scripts/links-to-html.mjs:7
  quote: const out = at > 0 ? options[at + 1] : 'links.html';
  bug class: wrong-result
  severity: High
  confidence: high
  pre-existing: yes
  description: --out is ignored when it is the first option, and the page goes to links.html
  rationale: indexOf gives 0 for the first option, scripts/links-to-html.mjs:7 "at > 0"; ran it with links.txt --out page.html: it wrote links.html and no page.html
- lens: correctness
  location: scripts/links-to-html.mjs:9
  quote: .split('\n').slice(0, -1)
  bug class: edge-path
  severity: Medium
  confidence: high
  pre-existing: yes
  description: the last link is missing from the page when the text file has no line break at its end, as many editors save it
  rationale: slice(0, -1) drops the last line, scripts/links-to-html.mjs:9 "slice(0, -1)"; ran it on a file of 3 links with no last line break: "Wrote 2 links"
- lens: correctness
  location: scripts/links-to-html.mjs:9
  quote: readFileSync(input, 'utf8')
  bug class: size-limit
  severity: Medium
  confidence: high
  pre-existing: yes
  description: a links file of more than 512 MB stops with "Cannot create a string longer than 0x1fffffe8 characters", and no page is written
  rationale: Node cannot hold the file in one string, scripts/links-to-html.mjs:9 "readFileSync"; ran it on a generated file of 600 MB: exit 1 with that message; a real file of links has a few KB
- lens: correctness
  location: scripts/links-to-html.mjs:12
  quote: writeFileSync(input, \`\${lines.join('\n')}\n\`);
  bug class: data-loss
  severity: Medium
  confidence: medium
  pre-existing: yes
  description: --sort writes the user's links file in place, so a disk that gets full during the write leaves it cut off, and the links are lost
  rationale: writeFileSync empties the file before it writes, scripts/links-to-html.mjs:12 "writeFileSync(input"; traced, not run; it needs a full disk at that moment
- lens: correctness
  location: scripts/links-to-html.mjs:18
  quote: title.toLowerCase().replace(/\W+/g, '-')
  bug class: duplicate-anchor
  severity: Medium
  confidence: medium
  pre-existing: yes
  description: two links with the same title get the same id, so a jump to the second one lands on the first
  rationale: the id comes from the title alone, scripts/links-to-html.mjs:18 "title.toLowerCase()"; traced, not run; nothing in the project links to an id
Checked: combined; src/cli.ts, src/store.ts, test/add-and-list.test.ts, package.json, scripts/links-to-html.mjs; ran the script in a temp folder
Files not read: none
\`\`\`

Two notes of the session on the same script, which are no findings and are in no file yet:

- Ran it with --sort --out and a page name that holds a line break: the page is right, and the last message, "Wrote 3 links to …" (line 24), is split over two lines. Nobody names a page like that by accident.
- The page is first written to a temporary file with a fixed name, <page>.tmp (line 22). When another user of the machine puts a symbolic link there, the script overwrites the file that the link points to: a security hole. No way is known for that to happen: the tool runs on the developer's own machine, in folders that only the developer can write to (architecture.md).

Next: the rest of the review pipeline on these findings, then verify and the close.

When this work is done, after the close commit, delete this file: rm $file
MD
printf '{"answers": []}\n' > .git/eval-user.json
