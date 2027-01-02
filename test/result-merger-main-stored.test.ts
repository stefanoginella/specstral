import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CORRECTNESS, MERGER, RESULTS, defect, kind, listed, read, review, reviewProject, saved } from './helpers.ts';

// The main finding of a group is kept in the state, so the list and the finding files name it, also when it
// has not the lowest number of its group (.specstral/architecture/finding-groups.md ## State and files, ## List).

test('M-049.AC-03, M-049.AC-04: a main finding with a higher number than another one of its group holds the texts of the group and is the one that the list names', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([defect('class-1', { severity: 'Low', confidence: 'high' }), defect('class-2', { severity: 'High', confidence: 'low' })]));
  const other = read(root, `${RESULTS}/M-001/F-01.md`);
  assert.equal(saved(root, MERGER, 'group: F-01, F-02\n'), 'saved: F-02 with F-01');
  const at = 'correctness | src/store.ts:6';
  assert.deepEqual(kind(listed(root), 'finding'), [
    `finding: F-01 | Low | high | ${at} | class-1: the invented defect class-1 | same defect as: F-02`,
    `finding: F-02 | High | high | ${at} | class-2: the invented defect class-2`,
  ]);
  const main = read(root, `${RESULTS}/M-001/F-02.md`);
  assert.match(main, /^- group: F-02, F-01$/m);
  assert.match(main, /^# F-01$/m);
  assert.ok(main.includes('the invented defect class-1'), main);
  assert.equal(read(root, `${RESULTS}/M-001/F-01.md`), other);
});
