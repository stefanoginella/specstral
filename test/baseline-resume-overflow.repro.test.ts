import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, commitAll, type RunResult } from './helpers.ts';

// F-67 repro: on a resume with verifiers due for an earlier High and a --budget whose reserve
// plus spare lens agents is too small, the contract defers the last pending unit that is not
// spawned and gives its agent to the verifiers (.specstral/architecture/baseline-findings.md
// Overflow). `next` must hand out the whole panel of F-01, not the waiting lens unit.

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
const spawns = (out: string) => out.split('\n').filter((l) => l.startsWith('spawn: ')).map((l) => l.slice('spawn: '.length));

const GUARD = ['import { deny } from "./deny.ts";', '', 'export function handle(req: { token: string }, res: { end(s: string): void }, expected: string) {', '  const token = req.token;', '  if (token !== expected) return deny(res);', '  res.end("ok");', '}', ''];

function lens(unit: string, finding: boolean): string {
  const lines = [`agent: lens ${unit}`];
  if (finding) {
    lines.push('- lens: security', '  location: src/api/guard.ts:5', '  quote: token !== expected', '  bug class: missing-auth', '  severity: High', '  confidence: high', '  pre-existing: no', '  description: a token compare that a timing attack can probe', '  rationale: src/api/guard.ts:5 "token !== expected" compares with a plain operator', '  fix: compare in constant time');
  } else lines.push('No findings.');
  lines.push(`Checked: ${unit.split('#')[1]}; src/api; no runs`, 'Files not read: none');
  return `${lines.join('\n')}\n`;
}
function vote(id: string, method: string): string {
  return [`agent: verifier ${id} ${method}`, 'verdict: confirmed', `method: ${method === 'reproduce' ? '1 reproduce' : method === 'trace' ? '2 trace' : '3 spec'}`, 'severity: High', 'evidence: src/api/guard.ts:5 "token !== expected" compares with a plain operator', 'other defect: none', ''].join('\n');
}

test('F-67: a resume with too small a budget defers the waiting unit so the whole panel runs', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/api/guard.ts', GUARD.join('\n'));
  write(root, 'src/api/deny.ts', 'export const deny = (res: { end(s: string): void }) => res.end("no");\n');
  commitAll(root, 'feat: add the app');

  // Session 1: 3 units, budget 3 (lens 2, verifiers 1): one unit deferred, a High F-01, no verifier.
  ok(baseline(root, ['scan', 'src']));
  ok(fed(root, ['units', 'src', '--budget', '3'], 'area: src/api http -\n'));
  const ids = spawns(ok(baseline(root, ['next', 'src']))).filter((s) => s.startsWith('lens ')).map((s) => s.slice(5));
  for (const id of ids) ok(fed(root, ['record', 'src'], lens(id, id.endsWith('#security'))));

  // Session 2: resume with --budget 3: lens 2, verifiers 1; 1 runnable unit; 3 verifiers due.
  ok(baseline(root, ['scan', 'src']));
  const units = ok(baseline(root, ['units', 'src', '--budget', '3']));
  assert.match(units, /^due: F-01 reproduce,trace,spec$/m, units);
  assert.match(units, /^budget: 3 \(lens 2, verifiers 1\)$/m, units);

  // The spawn loop until done; every verifier gets a confirmed vote.
  const all: string[] = [];
  for (let i = 0; i < 10; i++) {
    const out = ok(baseline(root, ['next', 'src']));
    const got = spawns(out);
    all.push(...got.filter((s) => !s.startsWith(' ')));
    if (got.length === 0) break;
    for (const s of got) {
      if (s.startsWith('verifier ')) { const [, id, m] = s.split(' '); ok(fed(root, ['record', 'src'], vote(id!, m!))); }
      else if (s.startsWith('lens ')) ok(fed(root, ['record', 'src'], lens(s.slice(5), false)));
    }
  }
  assert.ok(all.includes('verifier F-01 spec'), `spawns: ${all.join(' | ')}`);
});
