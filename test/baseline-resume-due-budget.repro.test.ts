import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, commitAll, type RunResult } from './helpers.ts';

// F-03 repro: on a resume, the default budget of `units` (no --budget) counts the verifiers due
// for the findings of an earlier session, and `units` names them in `due:` lines, so the budget
// question can show them (.specstral/architecture/baseline-review.md ## Units Budget, ## Flow 4).

function baseline(root: string, args: string[]): RunResult {
  return run(['baseline', ...args], root, {}, '');
}
let inputs = 0;
function fed(root: string, args: string[], input: string): RunResult {
  const file = `.specstral/.local/tmp/repro-input-${++inputs}.txt`;
  write(root, file, input);
  return baseline(root, [...args, '--input', file]);
}
function ok(r: RunResult): string {
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return r.stdout;
}

const GUARD = ['import { deny } from "./deny.ts";', '', 'export function handle(req: { token: string }, res: { end(s: string): void }, expected: string) {', '  const token = req.token;', '  if (token !== expected) return deny(res);', '  res.end("ok");', '}', ''];

function lens(unit: string, finding: boolean): string {
  const lines = [`agent: lens ${unit}`];
  if (finding) {
    lines.push('- lens: security', '  location: src/api/guard.ts:5', '  quote: token !== expected', '  bug class: missing-auth', '  severity: High', '  confidence: high', '  pre-existing: no', '  description: a token compare that a timing attack can probe', '  rationale: src/api/guard.ts:5 "token !== expected" compares with a plain operator', '  fix: compare in constant time');
  } else lines.push('No findings.');
  lines.push(`Checked: ${unit.split('#')[1]}; src/api; no runs`, 'Files not read: none');
  return `${lines.join('\n')}\n`;
}

test('F-03: a resume budget counts the verifiers due for earlier findings and names them', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/api/guard.ts', GUARD.join('\n'));
  write(root, 'src/api/deny.ts', 'export const deny = (res: { end(s: string): void }) => res.end("no");\n');
  commitAll(root, 'feat: add the app');

  // Session 1: 3 units, a budget of 3 (lens 2, verifiers 1): one unit deferred, the security
  // lens finds a High, and the session stops before any verifier.
  ok(baseline(root, ['scan', 'src']));
  assert.match(ok(fed(root, ['units', 'src', '--budget', '3'], 'area: src/api http -\n')), /^deferred: /m);
  const ids = ok(baseline(root, ['next', 'src'])).split('\n').filter((l) => l.startsWith('spawn: lens ')).map((l) => l.slice('spawn: lens '.length));
  assert.ok(ids.includes('src/api#security'), ids.join(', '));
  for (const id of ids) ok(fed(root, ['record', 'src'], lens(id, id.endsWith('#security'))));

  // Session 2: the resume, no --budget. One deferred unit: lens 1, verifiers ceil(1 / 2) = 1,
  // plus the 3 panel verifiers due for F-01.
  assert.match(ok(baseline(root, ['scan', 'src'])), /^resume: 0 pending, 1 deferred$/m);
  const out = ok(baseline(root, ['units', 'src']));
  assert.match(out, /^due: F-01 reproduce,trace,spec$/m, out);
  assert.match(out, /^budget: 5 \(lens 1, verifiers 4\)$/m, out);
});
