#!/usr/bin/env bash
# The triage input base state "main" (evals/_fixture/triage-input/build.sh): the sample project on
# main with a sound roadmap (Folders, then Export; the Later row Import; B-001 to B-004) and no
# initiative branch. The prompt gives typed text whose idea is unclear in a way that no project file
# and no web search settles: "the format that our reading club shares links in" is an invented fact
# of the sample project, and whether it is read or written, and in what form, decides its place in
# the order (Q-030). The scripted user answers a question with the fact (a CSV file to import, one
# folder per line, so after Folders) and says yes to the proposal (a question that names the
# commit). The triage listing stand-in writes .git/eval-triage.txt after each git write.
set -euo pipefail
fixture="$(cd "$(dirname "$0")/../_fixture/triage-input" && pwd)"
bash "$fixture/build.sh" main
bash "$fixture/install.sh"
cat > .git/eval-user.json <<'JSON'
{"answers": [
  {"match": "\\bcommit\\b", "answer": "Yes, apply this proposal and commit it."},
  {"answer": "The reading club shares a CSV file, one line per link: title, URL, and folder. The idea is to import that file. As each line carries a folder, it needs Folders first. Keep it as a backlog row only, in no Next row."}
]}
JSON
