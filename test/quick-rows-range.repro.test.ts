import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write } from './helpers.ts';

// Regression tests of the next-row warnings of `check` (M-029 fix round 1, F-01 and F-10).

const ROADMAP = '.specstral/roadmap.md';

// ## Backlog holds only B-005.
function roadmap(row: string): string {
  return `# Roadmap\n\n## Next\n\n${row}\n\n## Backlog\n\n- B-005: Read the Firefox export format (added 2026-01-02)\n`;
}

function warnings(row: string): string[] {
  const root = project();
  write(root, ROADMAP, roadmap(row));
  const result = run(['check'], root);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  return result.stdout.trim().split('\n').filter((l) => l.startsWith('warn '));
}

test('F-01: a Quick: row whose range ends are gone, with a held row inside the range, keeps the row and drops each end', () => {
  const lines = warnings('- Quick: Fix (B-004 to B-006)');
  assert.equal(lines.length, 2, lines.join('\n'));
  for (const [line, id] of [[lines[0], 'B-004'], [lines[1], 'B-006']] as const) {
    assert.match(line ?? '', new RegExp(`Next: remove ${id} from the row\\.$`));
  }
});

test('F-10: an ID written twice in a row gives one warning', () => {
  const lines = warnings('- Quick: Fix (B-007, B-007)');
  assert.equal(lines.length, 1, lines.join('\n'));
  assert.match(lines[0] ?? '', /B-007/);
});
