import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, read, commitAll } from './helpers.ts';

// M-018 F-03: the findings of a free-form report had no scope check, so a report that names a file
// outside the scope path put that finding into the scope's run, while a SARIF result there is skipped.

test('a free-form normalizer finding on a file outside the scope path is skipped and counted, not imported', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/db.ts', 'export const find = (id: string) => query("SELECT * FROM rows WHERE id = " + id);\n');
  write(root, 'lib/run.ts', 'export const run = (code: string) => eval(code);\n');
  commitAll(root, 'feat: add the app');
  assert.equal(run(['baseline', 'scan', 'src'], root).status, 0);
  const report = '.specstral/.local/imports/audit.md';
  write(root, report, '# Audit\n\n1. SQL injection in src/db.ts line 1.\n2. eval of the input in lib/run.ts line 1.\n');
  const block = (location: string, quote: string, bugClass: string) => [`- lens: security`, `  location: ${location}`, `  quote: ${quote}`, `  bug class: ${bugClass}`, '  severity: High', '  confidence: high', '  pre-existing: no', '  description: the report names it', '  threat model: a caller; the input to the code; that the input is clean', '  rationale: the report names this line', '  fix: check the input'];
  const normalized = [...block('src/db.ts:1', '"SELECT * FROM rows WHERE id = " + id', 'injection'), ...block('lib/run.ts:1', 'eval(code)', 'code-injection'), 'Checked: security; the report, src/db.ts, lib/run.ts; no runs', 'Files not read: none', ''].join('\n');
  write(root, '.specstral/.local/tmp/normalized.txt', normalized);
  const out = run(['baseline', 'import', 'src', '--file', report, '--input', '.specstral/.local/tmp/normalized.txt'], root);
  assert.equal(out.status, 0, out.stdout + out.stderr);
  const findings = out.stdout.split('\n').filter((l) => l.startsWith('finding: '));
  assert.deepEqual(findings, ['finding: F-01 src/db.ts:1 injection'], out.stdout);
  assert.ok(out.stdout.split('\n').includes('skipped: 1 outside the scope'), out.stdout);
  const state = JSON.parse(read(root, '.specstral/.local/reviews/baseline-path-src/state.json')) as { findings: Array<{ location: string }> };
  assert.deepEqual(state.findings.map((f) => f.location), ['src/db.ts:1']);
});
