#!/usr/bin/env bash
# The sample project in the "brownfield-docs" state (evals/_fixture/sample.sh),
# with one more commit: a HISTORY.md in its own format, an AGENTS.md with a
# line that the Definition of Done repeats and a line that testing.md repeats
# (so batch 2 lists more than 5 lines), and 150 generated importer modules
# in src/importers/, so the tracked text is about 150k tokens (above the 100k
# limit of setup). The scripted user: on the batch-2 question, apply the
# proposed fixes but keep docs/plan-v1.md as a record; else the default
# reply of a text batch, or the first option of an ask batch.
set -euo pipefail
bash "$(dirname "$0")/../_fixture/sample.sh" brownfield-docs
cat > HISTORY.md <<'MD'
# History

## Version 1.4.0 (2026-05-02)

- `bookmarks list` prints the newest bookmark first.

## Version 1.0.0 (2025-11-20)

- First release: `bookmarks add` and `bookmarks list`.
MD
cat > AGENTS.md <<'MD'
# Agent notes

- Answer in short sentences, and end with the next step.
- A change is done when `npm test` passes.
- The tests live in `test/`, and `npm test` runs them.
MD
mkdir -p src/importers
for i in $(seq -w 1 150); do
  {
    printf "// Importer for the export format \"fmt-%s\" of an invented bookmark tool.\n" "$i"
    printf "import type { Bookmark } from '../store.ts';\n\n"
    printf "export const FORMAT_ID = 'fmt-%s';\n\n" "$i"
    printf "// The column names of the export, mapped to the bookmark fields.\n"
    printf "export const FIELD_MAP_%s: Record<string, keyof Bookmark> = {\n" "$i"
    for f in $(seq -w 1 60); do
      printf "  'link_%s_%s': 'url',\n  'name_%s_%s': 'title',\n" "$i" "$f" "$i" "$f"
    done
    printf "};\n\n"
    printf "// Reads one export file: one record per line, fields split by a tab.\n"
    printf "export function parseFmt%s(text: string): Bookmark[] {\n" "$i"
    printf "  const [header, ...rows] = text.split('\\\\n').filter((line) => line.trim() !== '');\n"
    printf "  const columns = (header ?? '').split('\\\\t');\n"
    printf "  return rows.map((row) => {\n"
    printf "    const cells = row.split('\\\\t');\n"
    printf "    const bookmark: Bookmark = { url: '' };\n"
    printf "    columns.forEach((column, index) => {\n"
    printf "      const field = FIELD_MAP_%s[column];\n" "$i"
    printf "      if (field === 'url') bookmark.url = cells[index] ?? '';\n"
    printf "      if (field === 'title' && cells[index]) bookmark.title = cells[index];\n"
    printf "    });\n"
    printf "    return bookmark;\n"
    printf "  }).filter((bookmark) => bookmark.url !== '');\n"
    printf "}\n"
  } > "src/importers/fmt-$i.ts"
done
git add -A
git commit -q -m "feat: add the history, the agent notes, and the importers"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "plan-v1\\.md[`*]*\\s*(:|—|–|->|→)", "answer": "Apply your proposed fixes, except: keep docs/plan-v1.md as a record."}
]}
JSON
