import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, read, commitAll, type RunResult } from './helpers.ts';

// M-016 review F-02: src/baseline/record.ts:60 CITE excluded `[` and `(` from a cited path, so a
// citation of a Next.js route such as `app/api/[id]/route.ts:2 "..."` matched only `id]/route.ts:2`;
// its quote check missed, each verifier vote had no shape, and the finding was never routed.

function baseline(root: string, args: string[]): RunResult {
  return run(['baseline', ...args], root, {}, '');
}

let inputs = 0;
function fed(root: string, args: string[], input: string): RunResult {
  const file = `.specstral/.local/tmp/repro-input-${++inputs}.txt`;
  write(root, file, input);
  return baseline(root, [...args, '--input', file]);
}

function ok(result: RunResult): string {
  assert.equal(result.status, 0, result.stdout + result.stderr);
  return result.stdout;
}

function values(stdout: string, key: string): string[] {
  return stdout
    .split('\n')
    .filter((line) => line.startsWith(`${key}: `))
    .map((line) => line.slice(key.length + 2));
}

const ROUTE = ['import { db } from "../../../lib/db.ts";', 'export const GET = (req: { query: { id: string } }) => db.query(req.query.id);', ''].join('\n');

function setup(routePath: string): { root: string; unit: string } {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, routePath, ROUTE);
  write(root, 'src/lib/db.ts', 'export const db = { query: (sql: string) => sql };\n');
  commitAll(root, 'feat: add the app');
  ok(baseline(root, ['scan', 'src']));
  const unitsOut = ok(fed(root, ['units', 'src', '--budget', '12'], 'area: src/app http -\narea: src/lib - -\n'));
  const unit = values(unitsOut, 'unit').map((u) => u.split(' ')[0]!).find((u) => u.startsWith('src/app') && u.endsWith('#security'));
  assert.ok(unit, unitsOut);
  assert.ok(values(ok(baseline(root, ['next', 'src'])), 'spawn').includes(`lens ${unit}`));
  return { root, unit };
}

function lens(unit: string, path: string): string {
  return [
    `agent: lens ${unit}`,
    '- lens: security',
    `  location: ${path}:2`,
    '  quote: db.query(req.query.id)',
    '  bug class: sql-injection',
    '  severity: High',
    '  confidence: high',
    '  pre-existing: no',
    '  description: the route passes the request id into a raw query',
    '  threat model: any caller; the HTTP route; that the id is a number',
    `  rationale: ${path}:2 "db.query(req.query.id)" takes the id unchecked`,
    '  fix: bind the id as a query parameter',
    `Checked: security; ${path}; no runs`,
    'Files not read: none',
    '',
  ].join('\n');
}

function vote(id: string, method: 'reproduce' | 'trace' | 'spec', path: string): string {
  const used = { reproduce: '1 reproduce', trace: '2 trace', spec: '3 spec' }[method];
  return [`agent: verifier ${id} ${method}`, 'verdict: confirmed', `method: ${used}`, 'severity: High', `evidence: ${path}:2 "db.query(req.query.id)" passes the raw id`, 'trigger: GET /api/1 OR 1=1 → every row', 'other defect: none', ''].join('\n');
}

function runCase(routePath: string): { votes: string[]; report: string } {
  const { root, unit } = setup(routePath);
  const first = ok(fed(root, ['record', 'src'], lens(unit, routePath)));
  assert.equal(values(first, 'finding')[0]?.split(' ')[0], 'F-01', first);
  assert.deepEqual(values(first, 'rejected'), [], first);
  const votes: string[] = [];
  // Each verifier spawn of next, and its one respawn after a return with no shape.
  for (let round = 0; round < 2; round++) {
    const spawns = values(ok(baseline(root, ['next', 'src'])), 'spawn').filter((s) => s.startsWith('verifier F-01 '));
    for (const spawn of spawns) {
      const method = spawn.split(' ')[2] as 'reproduce' | 'trace' | 'spec';
      votes.push(ok(fed(root, ['record', 'src'], vote('F-01', method, routePath))));
    }
  }
  ok(baseline(root, ['report', 'src']));
  return { votes, report: read(root, '.specstral/.local/reviews/baseline-path-src/report.md') };
}

function check(routePath: string): void {
  const { votes, report } = runCase(routePath);
  const noShape = votes.filter((o) => values(o, 'return').includes('no shape'));
  assert.equal(noShape.length, 0, `votes with no shape:\n${noShape.join('\n---\n')}`);
  assert.match(report, /\| F-01 \|[^\n]*\| confirmed \|/, report);
  assert.match(report, /sql-injection in [^\n]*F-01 → plan/, report);
}

test('control: a plain route path gets its 3 votes recorded, and its finding is confirmed and routed', () => {
  check('src/app/api/item/route.ts');
});

test('F-02: a Next.js dynamic route [id] gets its 3 votes recorded, and its finding is confirmed and routed', () => {
  check('src/app/api/[id]/route.ts');
});

test('F-02: a Next.js route group (auth) gets its 3 votes recorded, and its finding is confirmed and routed', () => {
  check('src/app/(auth)/login/route.ts');
});

test('F-02: a rationale quote over a line range <n>-<m> is checked and cut to its file:line range', () => {
  const routePath = 'src/app/api/item/route.ts';
  const { root, unit } = setup(routePath);
  const ranged = lens(unit, routePath).replace(`rationale: ${routePath}:2 "db.query(req.query.id)"`, `rationale: ${routePath}:1-2 "db.query(req.query.id)"`);
  const out = ok(fed(root, ['record', 'src'], ranged));
  assert.deepEqual(values(out, 'rejected'), [], out);
  assert.equal(values(out, 'finding').length, 1, out);
  const state = read(root, '.specstral/.local/reviews/baseline-path-src/state.json');
  assert.equal(state.includes('db.query(req.query.id)'), false, 'the range quote is cut from the state');
  assert.ok(state.includes(`${routePath}:1-2 takes the id unchecked`), state);
});
