#!/usr/bin/env bash
# The sample project in the "lean-review" state (evals/_fixture/sample.sh),
# with two lens rows in the approved spec, and one more build commit that
# changes AGENTS.md outside the block. The diff adds user commands and has no
# user doc, so it triggers documentation quality (D-03 removes it) and agent
# instructions, and not performance (D-02 adds it).
set -euo pipefail
evals="$(cd "$(dirname "$0")/.." && pwd)"
# The rows must be in the spec before its approval, and a new approval of a
# building milestone needs new AC tests: so the state is built from a copy of
# the fixture whose spec has the rows.
copy="$(mktemp -d)"
trap 'rm -rf "$copy"' EXIT
mkdir "$copy/evals"
cp -R "$evals/_fixture" "$copy/evals/"
ln -s "$evals/../plugin" "$copy/plugin"
cat >> "$copy/evals/_fixture/defined/.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/spec.md" <<'MD'
| D-02 | Add the `performance` lens to the review | The user asked for it at the approval | Only the lenses that the diff needs |
| D-03 | Remove the `documentation quality` lens from the review | The user asked for it at the approval: a later milestone writes the user doc | Run it when the diff needs it |
MD
bash "$copy/evals/_fixture/sample.sh" lean-review
grep -q '^| D-03 | Remove the `documentation quality` lens' .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/spec.md
printf '\n## Project notes\n\n- Run `npm test` before each commit; the tests use a temp data file.\n' >> AGENTS.md
git add AGENTS.md
git commit -q -F - <<'MSG'
docs: add the test command to the agent notes

Refs: M-001
MSG
