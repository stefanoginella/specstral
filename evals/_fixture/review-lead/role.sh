#!/usr/bin/env bash
# Adds the review_lead role with the given value to .specstral/config.yaml of the sample project in the current
# folder, and commits it.
#   role.sh '<model> <effort>'
set -euo pipefail
cfg=.specstral/config.yaml
awk -v value="$1" '/^  mechanical: / { print "  review_lead: " value } { print }' "$cfg" > .git/eval-config.yaml
grep -qx "  review_lead: $1" .git/eval-config.yaml
mv .git/eval-config.yaml "$cfg"
git add "$cfg"
git commit -q -m "chore: set the model of the review lead"
