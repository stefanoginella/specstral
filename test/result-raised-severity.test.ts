import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CORRECTNESS, EMPTY_TITLE, RESULTS, SECURITY, read, refusal, review, reviewProject, run, saved } from './helpers.ts';

// The higher severity of a finding that came back counts in its file, in check, and at done
// (M-048.AC-04, M-048.AC-07, M-048 F-49, F-50).

test('M-048.AC-04: the file of a finding that came back shows the raised severity, and no longer the lower one', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  assert.match(read(root, `${RESULTS}/M-001/F-01.md`), /\bseverity: Medium\b/);
  assert.equal(saved(root, SECURITY, review([{ ...EMPTY_TITLE, severity: 'High' }])), 'again: F-01');
  const text = read(root, `${RESULTS}/M-001/F-01.md`);
  assert.match(text, /\bseverity: High\b/);
  assert.doesNotMatch(text, /\bMedium\b/);
});

test('M-048.AC-07: a Low finding that comes back as High needs its row in check and at done', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([{ ...EMPTY_TITLE, severity: 'Low' }]));
  assert.equal(run(['check', 'M-001'], root).status, 0);
  assert.equal(saved(root, SECURITY, review([{ ...EMPTY_TITLE, severity: 'High' }])), 'again: F-01');
  assert.match(run(['check', 'M-001'], root).stdout, /^error \S+report\.md finding-row: .*\bF-01\b/m);
  assert.match(refusal(run(['set', 'M-001', 'done'], root)).head, /^finding-row: .*\bF-01\b/);
});
