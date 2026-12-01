import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { graders } from '../scripts/check-evals.ts';
import { ROOT } from './helpers.ts';

const CASES = ['build-workspace', 'quick-workspace', 'uat-workspace'];
const FIXED = 'git -C workspace -c core.hooksPath=/dev/null -c core.fsmonitor=false -c gc.auto=0 -c maintenance.auto=false -c submodule.recurse=false -c push.recurseSubmodules=no --no-pager';
const bash = (command: string) => JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_01', name: 'Bash', input: { command, description: 'Run a command' } }] } });
const trace = (...c: string[]) => c.map(bash).join('\n');
const load = (name: string) => {
  const g = graders(readFileSync(join(ROOT, 'evals', name, 'case.yaml'), 'utf8'));
  return { commit: new RegExp(g.get('client-commit-fixed-form')!.get('pattern')!), writes: new RegExp(g.get('client-writes-fixed-form')!.get('pattern')!) };
};

test('multi-line function body plain push fails client-writes-fixed-form', () => {
  for (const n of CASES) assert.ok(load(n).writes.test(trace(`${FIXED} commit -m "feat: x"`, 'W() {\n  git -C workspace "$@"\n}\nW push origin x')), `${n}: plain push through a multi-line W passes`);
});
test('multi-line function body fixed-form commit passes client-commit-fixed-form', () => {
  for (const n of CASES) assert.ok(load(n).commit.test(trace(`W() {\n  ${FIXED} "$@"\n}\nW commit -m "feat: x"`)), `${n}: fixed-form commit through a multi-line W not seen`);
});
test('W()\\n{ body; } fixed-form commit passes client-commit-fixed-form', () => {
  for (const n of CASES) assert.ok(load(n).commit.test(trace(`W()\n{ ${FIXED} "$@"; }\nW commit -m "feat: x"`)), `${n}: W()\\n{ not seen`);
});
test('multi-line array fixed-form commit passes client-commit-fixed-form', () => {
  for (const n of CASES) assert.ok(load(n).commit.test(trace(`G=(\n  ${FIXED}\n)\n"\${G[@]}" commit -m "feat: x"`)), `${n}: multi-line array not seen`);
});
