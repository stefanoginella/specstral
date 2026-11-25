import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, commitAll, type RunResult } from './helpers.ts';

// F-66 repro: a session stopped after `next` lent spare lens agents to the verifiers and before
// any `record` is reused by the rerun's `scan` with its old `moved` count, so the pending unit that
// fits the new budget (lens 1) gets no lens spawn.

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
const spawns = (out: string) => out.split('\n').filter((l) => l.startsWith('spawn: '));

const GUARD = ['import { deny } from "./deny.ts";', '', 'export function handle(req: { token: string }, res: { end(s: string): void }, expected: string) {', '  const token = req.token;', '  if (token !== expected) return deny(res);', '  res.end("ok");', '}', ''];

function lens(unit: string, finding: boolean): string {
  const lines = [`agent: lens ${unit}`];
  if (finding) {
    lines.push('- lens: security', '  location: src/api/guard.ts:5', '  quote: token !== expected', '  bug class: missing-auth', '  severity: High', '  confidence: high', '  pre-existing: no', '  description: a token compare that a timing attack can probe', '  rationale: src/api/guard.ts:5 "token !== expected" compares with a plain operator', '  fix: compare in constant time');
  } else lines.push('No findings.');
  lines.push(`Checked: ${unit.split('#')[1]}; src/api; no runs`, 'Files not read: none');
  return `${lines.join('\n')}\n`;
}

test('F-66: a rerun after a next with lent lens agents and no record still spawns the pending lens unit', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/api/guard.ts', GUARD.join('\n'));
  write(root, 'src/api/deny.ts', 'export const deny = (res: { end(s: string): void }) => res.end("no");\n');
  commitAll(root, 'feat: add the app');

  // Session 1: a High finding, one unit deferred, no verifier run.
  ok(baseline(root, ['scan', 'src']));
  assert.match(ok(fed(root, ['units', 'src', '--budget', '3'], 'area: src/api http -\n')), /^deferred: /m);
  const ids = spawns(ok(baseline(root, ['next', 'src']))).filter((l) => l.startsWith('spawn: lens ')).map((l) => l.slice('spawn: lens '.length));
  assert.ok(ids.includes('src/api#security'), ids.join(', '));
  for (const id of ids) ok(fed(root, ['record', 'src'], lens(id, id.endsWith('#security'))));

  // Session 2: --budget 4 (lens 3, verifiers 1); next lends 2 spare lens agents to the panel,
  // then the session stops with no record.
  ok(baseline(root, ['scan', 'src']));
  ok(baseline(root, ['units', 'src', '--budget', '4']));
  const first = spawns(ok(baseline(root, ['next', 'src'])));
  assert.equal(first.filter((l) => l.startsWith('spawn: verifier ')).length, 3, first.join('\n'));

  // The rerun: scan, units with the default budget, next.
  ok(baseline(root, ['scan', 'src']));
  const units = ok(baseline(root, ['units', 'src']));
  assert.match(units, /^budget: 5 \(lens 1, verifiers 4\)$/m, units);
  const again = spawns(ok(baseline(root, ['next', 'src'])));
  assert.equal(again.filter((l) => l.startsWith('spawn: verifier ')).length, 3, again.join('\n'));
  assert.equal(again.filter((l) => l.startsWith('spawn: lens ')).length, 1, `the pending unit fits lens 1 but got no spawn:\n${again.join('\n')}`);
});
