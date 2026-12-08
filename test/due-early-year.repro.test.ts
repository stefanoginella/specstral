import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write } from './helpers.ts';

// Review finding F-03 of M-026, guarding M-026.AC-01: check refuses only a due value that is no
// real YYYY-MM-DD date, and a year from 0000 to 0099 is a real date (no 1900 to 1999 shift).
test('M-026.AC-01: check prints no finding for a due date with a year below 100', () => {
  const root = project();
  write(root, '.specstral/roadmap.md', '## Backlog\n\n- B-001: Export the cart (due 0050-01-01) (added 2026-01-02)\n');
  const result = run(['check'], root);
  assert.equal(result.stdout, 'check: 0 errors, 0 warnings\n', result.stderr);
  assert.equal(result.status, 0);
});
