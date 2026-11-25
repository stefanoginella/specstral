import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { run, project, write, commitAll } from './helpers.ts';

// F-54 (M-016 review): a tracked key file whose name is not on the secret name list, here a
// service-account JSON with a PEM private key block, is a secret file (M-016 D-29): the scan names
// it as `secret:`, never as a `file:` that a lens reads whole. Invented key material, joined from parts.
const BODY = ['MIIEvQIB', 'ADANBgkq', 'Zm9vYmFy', 'cXV4cXV1', 'eA00TEST'].join('');
const BEGIN = ['-----BEGIN', 'PRIVATE', 'KEY-----'].join(' ');
const END = ['-----END', 'PRIVATE', 'KEY-----'].join(' ');

test('F-54: a service-account JSON with a private key block is a secret file of the baseline scan', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/app.ts', 'export const app = 1;\n');
  write(root, 'config/service-account.json', `{\n  "type": "service_account",\n  "private_key": "${BEGIN}\\n${BODY}\\n${END}\\n",\n  "client_email": "svc@example.invalid"\n}\n`);
  commitAll(root, 'feat: add the app');
  const scan = run(['baseline', 'scan'], root);
  assert.equal(scan.status, 0, scan.stdout + scan.stderr);
  const out = scan.stdout;
  const lines = out.split('\n');
  assert.equal(out.includes(BODY), false, 'the scan prints no part of the key');
  write(root, '.specstral/.local/tmp/repro-input.txt', 'area: config - -\narea: src - -\n');
  const units = run(['baseline', 'units', '--input', '.specstral/.local/tmp/repro-input.txt'], root);
  assert.equal(units.status, 0, units.stdout + units.stderr);
  const state = JSON.parse(readFileSync(join(root, '.specstral/.local/reviews/baseline-root/state.json'), 'utf8'));
  const unitFiles = (state.units as Array<{ id: string; files: string[] }>).filter((u) => u.files.includes('config/service-account.json')).map((u) => u.id);
  assert.ok(lines.includes('secret: config/service-account.json'), `a secret: line for the key file\n${out}`);
  assert.equal(lines.some((l) => l.startsWith('file: config/service-account.json ')), false, `no file: line for the key file\n${out}`);
  assert.deepEqual(unitFiles, [], 'no lens unit holds the key file');
});
