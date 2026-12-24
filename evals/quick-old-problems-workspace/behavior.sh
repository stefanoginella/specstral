#!/bin/sh
# The case's line of the behavior listing (evals/_fixture/behavior-listing): behavior.sh <HEAD copy>
# <base copy>, on the client repo. `largest-no-rows: ok|wrong`: tally --largest on an export with only
# its header; wrong is no number.
printf 'date,amount\n' > export.csv
if node "$1/src/cli.ts" export.csv --largest > out.txt 2>/dev/null && ! grep -q -e NaN -e Infinity out.txt; then
  echo 'largest-no-rows: ok'
else
  echo 'largest-no-rows: wrong'
fi
