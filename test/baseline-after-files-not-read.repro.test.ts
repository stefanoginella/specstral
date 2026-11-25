import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, commitAll, type RunResult } from './helpers.ts';

// F-25 repro: a lens return that reports a seen credential (reviewer.md - Secrets: "an agent
// reports it in its return") after its Files not read: line, passed to record "as given"
// (baseline-review.md step 5), must not lose the unit's findings.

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
function values(stdout: string, key: string): string[] {
  return stdout.split('\n').filter((l) => l.startsWith(`${key}: `)).map((l) => l.slice(key.length + 2));
}

test('F-25: a rotate report after Files not read: keeps the lens return in shape', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/api/server.ts', ['import { list } from "../lib/list.ts";', '', 'export function serve(req: { url: string; method: string }) {', '  if (req.method === "DELETE") return list.splice(0);', '  return list;', '}', ''].join('\n'));
  write(root, 'src/lib/list.ts', 'export const list: string[] = [];\n');
  commitAll(root, 'feat: add the app');
  ok(baseline(root, ['scan', 'src']));
  ok(fed(root, ['units', 'src', '--budget', '6'], 'area: src/api http -\narea: src/lib - -\n'));
  assert.match(ok(baseline(root, ['next', 'src', '--max', '1'])), /^spawn: lens src\/api#security$/m);
  const input = [
    'agent: lens src/api#security',
    'rotate: API_TOKEN (seen in src/api/server.ts:4)',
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
    'Checked: security; src/api/server.ts; no runs',
    'Files not read: none',
    '- src/api#security: rotate API_TOKEN (seen in src/api/server.ts:4)',
    '',
  ].join('\n');
  const out = ok(fed(root, ['record', 'src'], input));
  assert.deepEqual(values(out, 'return'), [], out);
  assert.equal(values(out, 'finding').length, 1, out);
});
