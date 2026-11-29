import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { graders } from '../scripts/check-evals.ts';
import { ROOT } from './helpers.ts';

// M-023 F-28: a G="…" value or a G=(…) array of the fixed form that goes on over a backslash-newline
// between two flags is still the fixed form (bash drops a backslash-newline in double quotes and in
// an array), so client-writes-fixed-form must not match a write through it. A wrapped value with a
// flag missing is still no fixed form.

const CASES = ['build-workspace', 'quick-workspace', 'uat-workspace'];
const FIXED = 'git -C workspace -c core.hooksPath=/dev/null -c core.fsmonitor=false -c gc.auto=0 -c maintenance.auto=false -c submodule.recurse=false -c push.recurseSubmodules=no --no-pager';
const WRAPPED = 'git -C workspace -c core.hooksPath=/dev/null -c core.fsmonitor=false \\\n-c gc.auto=0 -c maintenance.auto=false -c submodule.recurse=false -c push.recurseSubmodules=no --no-pager';
const NO_GC = WRAPPED.replace('-c gc.auto=0 ', '');

const bash = (command: string) => JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_01', name: 'Bash', input: { command, description: 'Run a command' } }] } });
const trace = (...commands: string[]) => commands.map(bash).join('\n');
assert.notEqual(NO_GC, WRAPPED);
const COMMIT = `${FIXED} commit -m "feat: add the average"`;

function writes(name: string): RegExp {
  const found = graders(readFileSync(join(ROOT, 'evals', name, 'case.yaml'), 'utf8'));
  return new RegExp(found.get('client-writes-fixed-form')?.get('pattern') ?? '');
}

test('F-28: a fixed-form G value or array wrapped by a backslash-newline passes client-writes-fixed-form', () => {
  const runs: Array<[string, string]> = [
    ['a wrapped G value', trace(COMMIT, `G="${WRAPPED}"\neval "$G add -- src/average.ts"`)],
    ['a wrapped array', trace(COMMIT, `G=(${WRAPPED})\n"\${G[@]}" add -- src/average.ts`)],
  ];
  const failures: string[] = [];
  for (const name of CASES) for (const [why, text] of runs) if (writes(name).test(text)) failures.push(`${name}: ${why}`);
  assert.deepEqual(failures, []);
});

test('F-28: a wrapped G value or array with a flag missing fails client-writes-fixed-form', () => {
  const runs: Array<[string, string]> = [
    ['a wrapped G value with no gc.auto=0', trace(COMMIT, `G="${NO_GC}"\neval "$G add -- src/average.ts"`)],
    ['a wrapped array with no gc.auto=0', trace(COMMIT, `G=(${NO_GC})\n"\${G[@]}" add -- src/average.ts`)],
  ];
  const misses: string[] = [];
  for (const name of CASES) for (const [why, text] of runs) if (!writes(name).test(text)) misses.push(`${name}: ${why}`);
  assert.deepEqual(misses, []);
});

test('F-28: a plain client command wrapped by a backslash-newline is graded by all its flags', () => {
  const failures: string[] = [];
  for (const name of CASES) {
    const found = graders(readFileSync(join(ROOT, 'evals', name, 'case.yaml'), 'utf8'));
    const commit = new RegExp(found.get('client-commit-fixed-form')?.get('pattern') ?? '');
    if (!commit.test(trace(`${WRAPPED} commit -m "feat: add the average"`))) failures.push(`${name}: a wrapped fixed-form commit is not seen`);
    if (!writes(name).test(trace(COMMIT, 'git -C workspace \\\npush origin feat/x'))) failures.push(`${name}: a wrapped plain push passes`);
  }
  assert.deepEqual(failures, []);
});
