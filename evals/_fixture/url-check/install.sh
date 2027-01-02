#!/usr/bin/env bash
# Adds the first code to the sample project in the current folder, after the "defined-strict" state (which has none):
# src/url.ts, the check of a URL, with its test and its architecture line, so that a build starts an explorer. It also
# sets the strict role to opus high, which the lean role does not have, so that a grader sees the role. One commit, of a
# type that no-test-commit of build-choices-together does not take for a commit of the run.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
mkdir -p src test
cp "$here/src/url.ts" src/url.ts
cp "$here/test/url.test.ts" test/url.test.ts
sed -i.bak 's/^  strict: opus medium$/  strict: opus high/' .specstral/config.yaml
awk '{ print } /^- `src\/store\.ts`: / { print "- `src/url.ts`: checks the form of a URL." }' .specstral/architecture.md > .specstral/architecture.md.tmp
mv .specstral/architecture.md.tmp .specstral/architecture.md
rm .specstral/config.yaml.bak
grep -q '^  strict: opus high$' .specstral/config.yaml
grep -q 'src/url\.ts' .specstral/architecture.md
git add -A
git commit -q -m "chore: add the check of a URL"
