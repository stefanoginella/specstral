import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write } from './helpers.ts';

// Review finding F-04 of M-026, guarding M-026.AC-01 and M-026.AC-03: the due field is the group
// directly before (added …), also in a row with no text before it.
const ROADMAP = '.specstral/roadmap.md';

test('M-026.AC-01: check prints an error for a bad due value of a row with no text before it', () => {
  const root = project();
  write(root, ROADMAP, '## Backlog\n\n- B-001: (due someday) (added 2026-01-02)\n');
  const result = run(['check'], root);
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stdout, /^error \.specstral\/roadmap\.md:3 \S/m);
});

test('M-026.AC-03: status prints the Due line of a due row with no text before its due field', () => {
  const root = project();
  write(root, ROADMAP, '## Backlog\n\n- B-001: (due 2020-01-02) (added 2020-01-01)\n');
  const result = run(['status'], root);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^Due: B-001 \(due 2020-01-02\) → \/specstral:plan$/m);
});
