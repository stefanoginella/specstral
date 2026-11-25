import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, commitAll, type RunResult } from './helpers.ts';

// Repro of the M-016 review finding F-01 (M-016.AC-02): when the verifiers due exceed the reserve,
// `specstral baseline record` moved the last `pending` lens unit to `deferred` and gave its agent to
// the verifiers. The session starts the agents of a step together, up to 8
// (plugin/references/agents.md), so that unit was already running; its return was still recorded and
// counted, and the lens and verifier spawns exceeded the confirmed budget. The flow runs as the skill
// runs it: `next` hands out the spawns, and `units` and `record` read an --input file (M-016 D-22, D-26).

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

const HIGH = [
  '- lens: security',
  '  location: src/api/server.ts:4',
  '  quote: req.method === "DELETE"',
  '  bug class: missing-auth',
  '  severity: High',
  '  confidence: high',
  '  pre-existing: no',
  '  description: a DELETE request clears the list with no token check',
  '  threat model: a page in the browser; the local port; that only the user calls it',
  '  rationale: src/api/server.ts:4 "list.splice(0)" runs for any caller',
  '  fix: check the token before the DELETE branch',
];

function lensReturn(unit: string, blocks: string[]): string {
  const group = unit.split('#')[1]!;
  const lines = [`agent: lens ${unit}`, ...(blocks.length > 0 ? blocks : ['No findings.']), `Checked: ${group}; ${unit.split('#')[0]}; no runs`, 'Files not read: none'];
  return `${lines.join('\n')}\n`;
}

function vote(id: string, method: string): string {
  const used = { reproduce: '1 reproduce', trace: '2 trace', spec: '3 spec', any: '2 trace' }[method]!;
  const lines = [`agent: verifier ${id} ${method}`, 'verdict: confirmed', `method: ${used}`, 'severity: High', 'evidence: src/api/server.ts:4 "list.splice(0)"', 'trigger: DELETE / → the list is empty', 'other defect: none'];
  return `${lines.join('\n')}\n`;
}

test('F-01 repro (M-016.AC-02): a deferral moves no lens unit that already runs, and the spawns stay within the confirmed budget', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/api/server.ts', ['import { list } from "../lib/list.ts";', '', 'export function serve(req: { url: string; method: string }) {', '  if (req.method === "DELETE") return list.splice(0);', '  return list;', '}', ''].join('\n'));
  write(root, 'src/lib/list.ts', 'export const list: string[] = [];\n');
  commitAll(root, 'feat: add the app');
  ok(baseline(root, ['scan', 'src']));

  // The confirmed budget: 6 agents (lens 4, verifiers 2).
  const unitsOut = ok(fed(root, ['units', 'src', '--budget', '6'], 'area: src/api http -\narea: src/lib - -\n'));
  assert.deepEqual(values(unitsOut, 'budget'), ['6 (lens 4, verifiers 2)'], unitsOut);
  const confirmed = 6;

  // Step 5: the 4 pending lens units start together (agents.md: up to 8 at once).
  const started = ok(baseline(root, ['next', 'src']));
  const running = values(started, 'spawn').map((s) => s.replace(/^lens /, ''));
  assert.equal(running.length, 4, started);
  let spawned = running.length;

  // The first return holds one High: 3 verifiers due, 2 in the reserve; the other 3 units run.
  const first = ok(fed(root, ['record', 'src'], lensReturn(running[0]!, HIGH)));
  assert.deepEqual(values(first, 'deferred'), [], first);

  // The other 3 running lens agents return; each return goes through record (Done when).
  let last = first;
  for (const id of running.slice(1)) last = ok(fed(root, ['record', 'src'], lensReturn(id, [])));

  // Then the spawns of next until done, each return recorded.
  for (let round = 0; round < 5; round++) {
    const out = ok(baseline(root, ['next', 'src']));
    if (out.split('\n').includes('done')) break;
    for (const spawn of values(out, 'spawn')) {
      const [kind, id, method] = spawn.split(' ');
      spawned++;
      last = ok(fed(root, ['record', 'src'], kind === 'verifier' ? vote(id!, method!) : lensReturn(id!, [])));
    }
  }
  const budgetLine = values(last, 'budget')[0]!;
  const spent = Number(/^(\d+) of/.exec(budgetLine)![1]);

  assert.ok(spawned <= confirmed, `the lens and verifier spawns after the question: ${spawned}, the confirmed budget: ${confirmed}`);
  assert.ok(spent <= confirmed, `record's own count: ${budgetLine}`);
});
