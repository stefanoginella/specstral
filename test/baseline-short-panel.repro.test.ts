import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, read, commitAll, type RunResult } from './helpers.ts';

// F-08: a High finding whose panel the reserve cut to 1 vote must not be rejected by one refuting
// vote (review.md ## Pipeline: a panel finding is rejected when 2 or 3 verifiers refute it; M-016 D-28).

const baseline = (root: string, args: string[]): RunResult => run(['baseline', ...args], root, {}, '');
let inputs = 0;
const fed = (root: string, args: string[], input: string): RunResult => {
  const file = `.specstral/.local/tmp/repro-input-${++inputs}.txt`;
  write(root, file, input);
  return baseline(root, [...args, '--input', file]);
};
function ok(r: RunResult): string {
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return r.stdout;
}
const values = (s: string, k: string) => s.split('\n').filter((l) => l.startsWith(`${k}: `)).map((l) => l.slice(k.length + 2));

test('F-08: one refuting vote of a High panel cut to 1 by the reserve does not reject it', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/api/server.ts', ['import { list } from "../lib/list.ts";', '', 'export function serve(req: { url: string; method: string }) {', '  if (req.method === "DELETE") return list.splice(0);', '  return list;', '}', ''].join('\n'));
  write(root, 'src/lib/list.ts', 'export const list: string[] = [];\n');
  commitAll(root, 'feat: add the app');
  ok(baseline(root, ['scan', 'src']));
  ok(fed(root, ['units', 'src', '--budget', '3'], 'area: src/api http -\narea: src/lib - -\n'));
  const lensUnits = values(ok(baseline(root, ['next', 'src'])), 'spawn').map((s) => s.replace(/^lens /, ''));
  ok(fed(root, ['record', 'src'], `agent: lens ${lensUnits[0]}\nNo findings.\nChecked: security; src/api; no runs\nFiles not read: none\n`));
  const second = lensUnits[1]!;
  const lens = [
    `agent: lens ${second}`,
    '- lens: correctness',
    '  location: src/api/server.ts:4',
    '  quote: req.method === "DELETE"',
    '  bug class: missing-auth',
    '  severity: High',
    '  confidence: high',
    '  pre-existing: no',
    '  description: a DELETE request clears the list with no token check',
    '  rationale: src/api/server.ts:4 "list.splice(0)" runs for any caller',
    '  fix: check the token before the DELETE branch',
    `Checked: ${second.split('#')[1]}; src/api; no runs`,
    'Files not read: none',
    '',
  ].join('\n');
  ok(fed(root, ['record', 'src'], lens));
  assert.deepEqual(values(ok(baseline(root, ['next', 'src'])), 'spawn'), ['verifier F-01 reproduce']);
  ok(fed(root, ['record', 'src'], ['agent: verifier F-01 reproduce', 'verdict: refuted', 'method: 1 reproduce', 'severity: High', 'evidence: src/api/server.ts:4 "list.splice(0)"', 'trigger: none', 'other defect: none', ''].join('\n')));
  ok(baseline(root, ['report', 'src']));
  const report = read(root, '.specstral/.local/reviews/baseline-path-src/report.md');
  const row = report.split('\n').find((l) => l.startsWith('| F-01 '));
  assert.ok(row, report);
  assert.doesNotMatch(row!, /\| rejected: /, 'one refuting vote of a cut panel rejects the High finding');
});
