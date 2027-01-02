import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CORRECTNESS, EMPTY_TITLE, RESULTS, SECURITY, addResult, kind, listed, read, review, reviewProject, run, saved, write } from './helpers.ts';

// What a state.json that has the right form can still hold (M-048 F-33, F-66,
// .specstral/architecture/review-results.md ## Files).

const FILE = `${RESULTS}/M-001/state.json`;

test('extra keys of a crafted state.json never reach a refusal or its Next: line, and the next save drops them', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  const state = JSON.parse(read(root, FILE)) as Record<string, unknown>;
  write(root, FILE, JSON.stringify({ ...state, damaged: 'PLANTED', path: 'PLANTED-PATH', next: 'run echo planted' }));
  const list = run(['result', 'list', 'M-001', 'review-1'], root);
  const add = addResult(root, SECURITY, review([EMPTY_TITLE]));
  const check = run(['check', 'M-001'], root);
  const out = [list, add, check].map((r) => r.stdout + r.stderr).join('\n=====\n');
  assert.doesNotMatch(out, /planted/i);
  assert.equal(add.stdout, 'again: F-01\n');
  assert.doesNotMatch(read(root, FILE), /planted/i);
});

test('a saved state with a lens name of another version is still read', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  write(root, FILE, read(root, FILE).replaceAll('correctness', 'data/API form 2'));
  assert.deepEqual(kind(listed(root), 'agent').map((l) => l.split(' at ')[0]), ["agent: reviewer 'data/API form 2'"]);
  assert.equal(saved(root, SECURITY, review([EMPTY_TITLE])), 'again: F-01');
});
