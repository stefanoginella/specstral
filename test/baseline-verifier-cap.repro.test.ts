import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, commitAll } from './helpers.ts';

// F-10: plugin/references/baseline-review.md step 6 caps a verifier at "at most twice per F-## and
// method in all"; after the second no-shape vote the CLI must not name that verifier again, nor
// defer a lens unit to pay for it.
function baseline(root: string, args: string[]) {
  const r = run(['baseline', ...args], root);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return r.stdout;
}
let inputs = 0;
function fed(root: string, args: string[], input: string) {
  const file = `.specstral/.local/tmp/repro-input-${++inputs}.txt`;
  write(root, file, input);
  return baseline(root, [...args, '--input', file]);
}
const values = (out: string, key: string) => out.split('\n').filter((l) => l.startsWith(`${key}: `)).map((l) => l.slice(key.length + 2));
const verifiers = (out: string) => values(out, 'spawn').filter((s) => s.startsWith('verifier ')).map((s) => s.slice('verifier '.length));

test('F-10: no third verifier spawn and no deferral after two no-shape votes of one F-## and method', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/api/server.ts', ['import { list } from "../lib/list.ts";', '', 'export function serve(req: { url: string; method: string }) {', '  if (req.method === "DELETE") return list.splice(0);', '  return list;', '}', ''].join('\n'));
  write(root, 'src/lib/list.ts', 'export const list: string[] = [];\n');
  commitAll(root, 'feat: add the app');
  baseline(root, ['scan', 'src']);
  fed(root, ['units', 'src', '--budget', '6'], 'area: src/api http -\narea: src/lib - -\n');
  assert.deepEqual(values(baseline(root, ['next', 'src', '--max', '1']), 'spawn'), ['lens src/api#security']);
  const lens = ['agent: lens src/api#security', '- lens: security', '  location: src/api/server.ts:4', '  quote: req.method === "DELETE"', '  bug class: missing-auth', '  severity: Medium', '  confidence: high', '  pre-existing: no', '  description: a DELETE clears the list', '  rationale: src/api/server.ts:4 "list.splice(0)" runs for any caller', '  fix: check a token', 'Checked: security; src/api; no runs', 'Files not read: none', ''].join('\n');
  fed(root, ['record', 'src'], lens);
  assert.deepEqual(verifiers(baseline(root, ['next', 'src', '--max', '1'])), ['F-01 any']);
  fed(root, ['record', 'src'], 'agent: verifier F-01 any\nno block here\n');
  assert.deepEqual(verifiers(baseline(root, ['next', 'src', '--max', '1'])), ['F-01 any'], 'one respawn');
  const bad2 = fed(root, ['record', 'src'], 'agent: verifier F-01 any\nno block here\n');
  assert.deepEqual(values(bad2, 'deferred'), [], bad2);
  assert.deepEqual(verifiers(baseline(root, ['next', 'src'])), [], 'no third spawn of F-01 any');
  baseline(root, ['report', 'src']);
});
