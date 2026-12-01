import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, commitAll } from './helpers.ts';

// F-04: with --budget larger than the units need, spare lens agents are not given to verifiers.
const ok = (r: { status: number | null; stdout: string; stderr: string }) => {
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return r.stdout;
};
const values = (out: string, key: string) => out.split('\n').filter((l) => l.startsWith(`${key}: `)).map((l) => l.slice(key.length + 2));
let inputs = 0;
const fed = (root: string, args: string[], input: string) => {
  const file = `.specstral/.local/tmp/repro-input-${++inputs}.txt`;
  write(root, file, input);
  return run(['baseline', ...args, '--input', file], root);
};

test('F-04: spare lens agents pay the verifiers before a pending unit is deferred', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/api/server.ts', ['import { list } from "../lib/list.ts";', '', 'export function serve(req: { url: string; method: string }) {', '  if (req.method === "DELETE") return list.splice(0);', '  return list;', '}', ''].join('\n'));
  write(root, 'src/lib/list.ts', 'export const list: string[] = [];\n');
  commitAll(root, 'feat: add the app');
  ok(run(['baseline', 'scan', 'src'], root));
  const units = ok(fed(root, ['units', 'src', '--budget', '30'], 'area: src/api http -\narea: src/lib - -\n'));
  assert.deepEqual(values(units, 'budget'), ['30 (lens 20, verifiers 10)'], units);
  assert.deepEqual(values(ok(run(['baseline', 'next', 'src', '--max', '1'], root)), 'spawn'), ['lens src/api#security']);
  const high = (line: number, quote: string, bugClass: string) => [
    '- lens: security', `  location: src/api/server.ts:${line}`, `  quote: ${quote}`, `  bug class: ${bugClass}`, '  severity: High', '  confidence: high', '  pre-existing: no',
    '  description: a defect', `  rationale: src/api/server.ts:${line} "${quote}" is wrong`, '  fix: fix it',
  ];
  const body = ['agent: lens src/api#security',
    ...high(1, 'import { list }', 'a-class'), ...high(3, 'export function serve', 'b-class'), ...high(4, 'list.splice(0)', 'data-loss'), ...high(5, 'return list', 'leak'),
    'Checked: security; src/api; no runs', 'Files not read: none', ''].join('\n');
  const out = ok(fed(root, ['record', 'src'], body));
  assert.equal(values(out, 'finding').length, 4, out);
  assert.deepEqual(values(out, 'deferred'), [], out);
});
