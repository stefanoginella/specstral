#!/usr/bin/env bash
# Marks each backlog row of .specstral/roadmap.md in the current folder as checked today (M-044): it
# puts ` Checked: <today>.` before the due and added groups of each `- B-###:` row that has no such
# date. So `specstral backlog` names no row of that file, and a triage starts no agent. A scaffold runs
# it after it wrote the file and before it commits it: the cases of the order, the merges, and the
# inputs test no check.
set -euo pipefail
today=$(date +%F)
file=.specstral/roadmap.md
sed -E \
  -e "/^- B-[0-9]+: /{/ Checked: [0-9]/!s/ \(added ([0-9-]+)\)\$/ Checked: $today. (added \1)/;}" \
  -e "s/ (\(due [^()]*\)) Checked: $today\. (\(added [0-9-]+\))\$/ Checked: $today. \1 \2/" \
  "$file" > "$file.tmp"
mv "$file.tmp" "$file"
