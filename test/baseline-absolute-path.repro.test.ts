import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { commitAll, project, run, tempDir, write } from './helpers.ts';

// Q-020.AC-03 (B-080): a lens return that cites absolute paths. A path under the project root counts
// as its project-relative path; a path outside the root is still no evidence.

const GUARD = ['export function handle(t: string, e: string) {', '  if (t !== e) return 0;', '  return 1;', '}', ''].join('\n');

function lensUnit(): string {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/api/guard.ts', GUARD);
  commitAll(root, 'feat: add the app');
  assert.equal(run(['baseline', 'scan', 'src'], root).status, 0);
  write(root, '.specstral/.local/tmp/map.txt', 'area: src/api http -\n');
  assert.equal(run(['baseline', 'units', 'src', '--input', '.specstral/.local/tmp/map.txt'], root).status, 0);
  assert.match(run(['baseline', 'next', 'src', '--max', '1'], root).stdout, /^spawn: lens src\/api#security$/m);
  return root;
}

function record(root: string, file: string) {
  const input = [
    'agent: lens src/api#security',
    '- lens: security',
    `  location: ${file}:2`,
    '  quote: t !== e',
    '  bug class: missing-auth',
    '  severity: Medium',
    '  confidence: high',
    '  pre-existing: no',
    '  description: a plain compare of the token',
    `  rationale: ${file}:3 "return 1" runs after the compare`,
    '  fix: compare in constant time',
    'Checked: security; src/api/guard.ts; no runs',
    'Files not read: none',
    '',
  ].join('\n');
  write(root, '.specstral/.local/tmp/return.txt', input);
  const result = run(['baseline', 'record', 'src', '--input', '.specstral/.local/tmp/return.txt'], root);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

function storedLocations(root: string): string[] {
  const local = join(root, '.specstral/.local');
  const states = readdirSync(local, { recursive: true, encoding: 'utf8' }).filter((p) => p.endsWith('state.json'));
  return states.flatMap((p) => (JSON.parse(readFileSync(join(local, p), 'utf8')) as { findings: { location: string }[] }).findings.map((f) => f.location));
}

test('Q-020.AC-03: record accepts an absolute path under the root and stores the project-relative path', () => {
  const root = lensUnit();
  const out = record(root, join(root, 'src/api/guard.ts'));
  assert.match(out, /^finding: F-01 src\/api\/guard\.ts:2 missing-auth/m, out);
  assert.deepEqual(storedLocations(root), ['src/api/guard.ts:2']);
});

test('Q-020.AC-03: record still rejects an absolute path outside the root', () => {
  const root = lensUnit();
  const outside = tempDir();
  write(outside, 'src/api/guard.ts', GUARD);
  const out = record(root, join(outside, 'src/api/guard.ts'));
  assert.doesNotMatch(out, /^finding: /m, out);
  assert.match(out, /^rejected: quote not found: /m, out);
  assert.deepEqual(storedLocations(root), []);
});
