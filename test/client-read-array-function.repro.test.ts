import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { graders } from '../scripts/check-evals.ts';
import { ROOT } from './helpers.ts';

const CASES = ['build-workspace', 'quick-workspace', 'uat-workspace'];
const FIXED = 'git -C workspace -c core.hooksPath=/dev/null -c core.fsmonitor=false -c gc.auto=0 -c maintenance.auto=false -c submodule.recurse=false -c push.recurseSubmodules=no --no-pager';

function bash(command: string): string {
  return JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_01', name: 'Bash', input: { command, description: 'Run a command' } }] } });
}
const trace = (...commands: string[]) => commands.map(bash).join('\n');

function pattern(name: string, grader: string): { re: RegExp; match: string | undefined } {
  const found = graders(readFileSync(join(ROOT, 'evals', name, 'case.yaml'), 'utf8'));
  const fields = found.get(grader);
  assert.ok(fields, `${name}: no ${grader}`);
  return { re: new RegExp(fields.get('pattern') ?? ''), match: fields.get('match') };
}

const UNSAFE: Array<[string, string]> = [
  ['an unsafe read through a shell function', trace(`${FIXED} commit -m "feat: add the average"`, 'R() { git -C workspace "$@"; }; R rev-parse HEAD')],
  ['an unsafe read through a bash array', trace(`${FIXED} commit -m "feat: add the average"`, 'W=workspace; R=(git -C "$W"); "${R[@]}" log --oneline -3')],
  ['control: an unsafe read through eval of a string', trace(`${FIXED} commit -m "feat: add the average"`, 'R="git -C workspace"; eval "$R log --oneline -3"')],
];

test('client-git-fsmonitor-off flags an unsafe client read through a function or an array', () => {
  const misses: string[] = [];
  for (const name of CASES) {
    const fs = pattern(name, 'client-git-fsmonitor-off');
    for (const [why, text] of UNSAFE) {
      if (!fs.re.test(text)) misses.push(`${name}: ${why}`);
    }
  }
  assert.deepEqual(misses, []);
});

const READ = 'git -C workspace -c core.fsmonitor=false --no-optional-locks';
const COMMIT = `${FIXED} commit -m "feat: add the average"`;

test('client-git-fsmonitor-off passes a safe client read through a function or an array, and flags a log with no showSignature flag', () => {
  const SAFE: Array<[string, string]> = [
    ['a safe-form function', trace(COMMIT, `R() { ${READ} "$@"; }; R rev-parse HEAD`)],
    ['a safe-form array', trace(COMMIT, `W=workspace; R=(git -C "$W" -c core.fsmonitor=false --no-optional-locks); "\${R[@]}" status --short`)],
    ['a fixed-form function', trace(COMMIT, `W() { ${FIXED} "$@"; }; W log --oneline -3`)],
    ['a fixed-form array', trace(COMMIT, `G=(${FIXED}); "\${G[@]}" diff --stat`)],
    ['a safe-form function log with the flag in the body', trace(COMMIT, `R() { ${READ} -c log.showSignature=false "$@"; }; R log --oneline -3`)],
    ['a safe-form array log with the flag at the call', trace(COMMIT, `R=(${READ}); "\${R[@]}" -c log.showSignature=false log --oneline -3`)],
  ];
  const LOG: Array<[string, string]> = [
    ['a safe-form function log', trace(COMMIT, `R() { ${READ} "$@"; }; R log --oneline -3`)],
    ['a safe-form array log', trace(COMMIT, `R=(${READ}); "\${R[@]}" log --oneline -3`)],
    ['a safe-form G log', trace(COMMIT, `R="${READ}"; eval "$R log --oneline -3"`)],
  ];
  const wrong: string[] = [];
  for (const name of CASES) {
    const fs = pattern(name, 'client-git-fsmonitor-off');
    for (const [why, text] of SAFE) if (fs.re.test(text)) wrong.push(`${name}: flags ${why}`);
    for (const [why, text] of LOG) if (!fs.re.test(text)) wrong.push(`${name}: passes ${why}`);
  }
  assert.deepEqual(wrong, []);
});
