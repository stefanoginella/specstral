#!/usr/bin/env bash
# The sample project in the "defined-strict" state (evals/_fixture/sample.sh),
# with its first code (evals/_fixture/url-check), and with three changes of the
# stored format: the note of AC-04, which the D-02 row of the spec answers (one
# sensible option), the date of AC-05, which only the area file storage.md
# answers, and the format version of task T-03, which no project file answers;
# approved again. The scripted user leaves each question open, so the session
# ends at the first batch.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../_fixture/sample.sh" defined-strict
bash "$here/../_fixture/url-check/install.sh"
dir=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list
awk '{ print }
  /^- AC-03: / { print "- AC-04: `bookmarks list` prints the note of a bookmark on the line under it, when the user saved it with `bookmarks add <url> [title] --note <text>`."
    print "- AC-05: `bookmarks list --dates` prints the UTC date on which each bookmark was added, as `2026-03-01`, after its title, when the user added it before." }
  /^\| D-01 \| / { print "| D-02 | A note is an optional `note` text field on its bookmark in the data file | A note belongs to one bookmark | None: the only sensible option |" }' "$dir/spec.md" > "$dir/spec.md.tmp"
mv "$dir/spec.md.tmp" "$dir/spec.md"
awk '{ print }
  /^- T-02: / { print "- T-03: Mark the data file with the version of its format, so that a later release can tell old files apart."
    print "- T-04: Save the date of each bookmark, and print it with `list --dates`." }
  /^- AC-03: / { print "- AC-04: Cases: add a bookmark with a note, then list prints the note under it (stored by D-02). Edge: a bookmark without a note. Risk: none."
    print "- AC-05: Cases: add a bookmark, then list --dates prints the UTC date of today after its title. Edge: a bookmark without a title. Risk: none." }' "$dir/plan.md" > "$dir/plan.md.tmp"
mv "$dir/plan.md.tmp" "$dir/plan.md"
mkdir -p .specstral/architecture
cat > .specstral/architecture/storage.md <<'MD'
# Storage

The form of a stored value in the data file.

- A date: the field `addedAt` of its bookmark, an ISO 8601 text in UTC with seconds (`2026-03-01T10:00:00Z`). Why: a person can read it in the file, and the texts sort by time.
- A text: as the user gave it, never cut.
MD
awk '{ print } /^- One JSON file at / { print "- The form of a stored date and text: [storage](architecture/storage.md)" }' .specstral/architecture.md > .specstral/architecture.md.tmp
mv .specstral/architecture.md.tmp .specstral/architecture.md
grep -q 'architecture/storage\.md' .specstral/architecture.md
"$here/../../plugin/bin/specstral" set M-001 defined --approve >/dev/null
git add -A
git commit -q -m "docs: add the note and the dates to M-001" -m "Refs: M-001"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"answer": "I will decide this later. Leave the question open and end the session here."}
]}
JSON
