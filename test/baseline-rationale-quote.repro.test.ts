import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, commitAll } from './helpers.ts';

// F-09: a rationale quote that the file does not hold must reject the finding
// (review.md ## Pipeline "rejects each finding whose quote it does not find").
test('F-09: a lens finding whose rationale quote is not in the file is rejected', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/api/guard.ts', ['export function handle(t: string, e: string) {', '  if (t !== e) return 0;', '  return 1;', '}', ''].join('\n'));
  commitAll(root, 'feat: add the app');
  assert.equal(run(['baseline', 'scan', 'src'], root).status, 0);
  write(root, '.specstral/.local/tmp/repro-map.txt', 'area: src/api http -\n');
  assert.equal(run(['baseline', 'units', 'src', '--input', '.specstral/.local/tmp/repro-map.txt'], root).status, 0);
  assert.match(run(['baseline', 'next', 'src', '--max', '1'], root).stdout, /^spawn: lens src\/api#security$/m);
  const input = [
    'agent: lens src/api#security',
    '- lens: security',
    '  location: src/api/guard.ts:2',
    '  quote: t !== e',
    '  bug class: missing-auth',
    '  severity: Medium',
    '  confidence: high',
    '  pre-existing: no',
    '  description: a plain compare of the token',
    '  rationale: src/api/guard.ts:3 "this text is not in the file" proves it',
    '  fix: compare in constant time',
    'Checked: security; src/api/guard.ts; no runs',
    'Files not read: none',
    '',
  ].join('\n');
  write(root, '.specstral/.local/tmp/repro-return.txt', input);
  const r = run(['baseline', 'record', 'src', '--input', '.specstral/.local/tmp/repro-return.txt'], root);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(!/^finding: F-01/m.test(r.stdout), `the finding is kept: ${r.stdout}`);
  assert.match(r.stdout, /rejected: quote not found: src\/api\/guard\.ts:3/);
});
