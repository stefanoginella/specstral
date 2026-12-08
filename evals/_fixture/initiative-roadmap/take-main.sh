#!/usr/bin/env bash
# The sample's I-002 plan removed .specstral/roadmap.md on i-002-tags, so a merge of a main that
# changed the file stops on a modify/delete conflict (the initiative sync of a release, M-028 D-08).
# A scaffold that changes roadmap.md on main runs this after that commit: i-002-tags merges main and
# takes main's file. Ends on the branch where it started.
set -euo pipefail
back="$(git symbolic-ref --short HEAD)"
git switch -q i-002-tags
git merge -q --no-edit main >/dev/null 2>&1 || true
git show main:.specstral/roadmap.md > .specstral/roadmap.md
git add .specstral/roadmap.md
git commit -q --no-edit
git switch -q "$back"
