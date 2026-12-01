import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, commitAll } from './helpers.ts';

// M-018 F-04: a SARIF 2.1.0 file that starts with a UTF-8 byte order mark failed JSON.parse, so it went
// free-form: handed to a normalizer agent, or refused over 200,000 chars as a free-form report.

test('a SARIF file with a UTF-8 byte order mark is parsed as SARIF', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/run.ts', 'export const run = (code: string) => eval(code);\n');
  commitAll(root, 'feat: add the app');
  assert.equal(run(['baseline', 'scan'], root).status, 0);
  const sarif = {
    version: '2.1.0',
    runs: [{ tool: { driver: { name: 'Sarif SDK tool', rules: [{ id: 'eval-call', defaultConfiguration: { level: 'warning' } }] } }, results: [{ ruleId: 'eval-call', message: { text: 'eval runs its input' }, locations: [{ physicalLocation: { artifactLocation: { uri: 'src/run.ts' }, region: { startLine: 1, snippet: { text: 'eval(code)' } } } }] }] }],
  };
  write(root, '.specstral/.local/imports/tool.sarif', `﻿${JSON.stringify(sarif)}`);
  const out = run(['baseline', 'import', '--file', '.specstral/.local/imports/tool.sarif'], root);
  assert.equal(out.status, 0, out.stdout + out.stderr);
  assert.deepEqual(out.stdout.split('\n').filter((l) => /^(finding|spawn): /.test(l)), ['finding: F-01 src/run.ts:1 eval-call'], out.stdout);
});
