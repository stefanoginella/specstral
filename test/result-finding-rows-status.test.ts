import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CORRECTNESS, EMPTY_TITLE, WS_SPEC, read, review, reviewProject, run, saved, write } from './helpers.ts';

// The rule finding-row reads only building units: the results folder is local, and the record changes
// with the branch (M-048.AC-07, M-048 F-97).

test('M-048.AC-07: check names no saved finding of a unit that is not building', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  assert.match(run(['check'], root).stdout, / finding-row: /);
  for (const status of ['planned', 'defined', 'done']) {
    write(root, WS_SPEC, read(root, WS_SPEC).replace(/\nstatus: \w+\n/, `\nstatus: ${status}\n`));
    for (const args of [['check'], ['check', 'M-001']]) assert.doesNotMatch(run(args, root).stdout, / finding-row: /, status);
  }
});
