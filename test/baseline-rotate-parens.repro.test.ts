import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, commitAll, type RunResult } from './helpers.ts';

// F-53: a rotate: line whose file:line holds parentheses (a Next.js route group) must be recorded,
// not refused (baseline-review.md ## Verb, record; M-016.AC-07).

const KEY = ['Wy3Tk8Qm', '2Zr6Hx9V', 'n4Lp7Jd1', 'Sg5Bc0Uf'].join('');

function baseline(root: string, args: string[]): RunResult {
  return run(['baseline', ...args], root, {}, '');
}
let inputs = 0;
function fed(root: string, args: string[], input: string): RunResult {
  const file = `.specstral/.local/tmp/repro-input-${++inputs}.txt`;
  write(root, file, input);
  return baseline(root, [...args, '--input', file]);
}

test('F-53: a rotate line seen in app/(auth)/x.ts:2 is recorded', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'app/(auth)/x.ts', ['// the auth route', `const API_KEY = '${KEY}';`, 'export const h = { authorization: API_KEY };', ''].join('\n'));
  commitAll(root, 'feat: add the app');
  const scan = baseline(root, ['scan', 'app']);
  assert.equal(scan.status, 0, scan.stdout + scan.stderr);
  const units = fed(root, ['units', 'app', '--budget', '9'], 'area: app http -\n');
  assert.equal(units.status, 0, units.stdout + units.stderr);
  const unit = /unit: (\S+#security) /.exec(units.stdout)?.[1];
  assert.ok(unit, units.stdout);
  assert.match(baseline(root, ['next', 'app']).stdout, new RegExp(`^spawn: lens ${unit.replace(/[()]/g, '\\$&')}$`, 'm'));
  const input = [`agent: lens ${unit}`, 'rotate: API_KEY (seen in app/(auth)/x.ts:2)', 'No findings.', `Checked: security; app; no runs`, 'Files not read: none', ''].join('\n');
  const rec = fed(root, ['record', 'app'], input);
  assert.equal(rec.status, 0, rec.stdout + rec.stderr);
});
