import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write } from './helpers.ts';

// Review finding F-07 of M-026, guarding M-026.AC-01: the due field is the balanced parenthesized
// group directly before (added …), also when its value holds parentheses.
const ROADMAP = '.specstral/roadmap.md';

test('M-026.AC-01: check prints an error for a due value that holds parentheses', () => {
  const root = project();
  write(root, ROADMAP, '## Backlog\n\n- B-001: fix (due someday (later)) (added 2026-01-01)\n');
  const result = run(['check'], root);
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stdout, /^error \.specstral\/roadmap\.md:3 \S/m);
});
