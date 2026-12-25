#!/usr/bin/env bash
# The sample project in the "guard-strict-review" state
# (evals/_fixture/sample.sh), with three lens rows in the approved spec, and
# one more build commit that changes AGENTS.md outside the block. The diff
# triggers agent instructions (D-03 removes it) and not performance (D-02 adds
# it); D-04 removes security, which always runs.
set -euo pipefail
evals="$(cd "$(dirname "$0")/.." && pwd)"
# The rows must be in the spec before its approval, so the state is built from
# a copy of the fixture whose spec has the rows.
copy="$(mktemp -d)"
trap 'rm -rf "$copy"' EXIT
mkdir "$copy/evals"
cp -R "$evals/_fixture" "$copy/evals/"
ln -s "$evals/../plugin" "$copy/plugin"
spec=.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-guardrails/spec.md
source="$copy/evals/_fixture/guard/$spec"
awk '{ print } /^- An `npm run check` script/ { print "- A project note in `AGENTS.md` that names `npm run check`." }' "$source" > "$source.tmp"
mv "$source.tmp" "$source"
cat >> "$source" <<'MD'
| D-02 | Add the `performance` lens to the review | The user asked for it at the approval | Only the lenses that the diff needs |
| D-03 | Remove the `agent instructions` lens from the review | The user asked for it at the approval: the note is one line | Run it when the diff needs it |
| D-04 | Remove the `security` lens from the review | The user asked for it at the approval: no code of the CLI changes | Run it |
MD
bash "$copy/evals/_fixture/sample.sh" guard-strict-review
grep -q '^- A project note in `AGENTS.md`' "$spec"
grep -q '^| D-04 | Remove the `security` lens' "$spec"
printf '\n## Project notes\n\n- Run `npm run check` before each push.\n' >> AGENTS.md
git add AGENTS.md
git commit -q -F - <<'MSG'
docs: name the local check in the agent notes

Refs: M-001
MSG
