import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { graders } from '../scripts/check-evals.ts';
import { ROOT } from './helpers.ts';

// F-30: a function definition that is never called runs no commit, so client-commit-fixed-form
// must not match it.
const CASES = ['build-workspace', 'quick-workspace', 'uat-workspace'];
const FIXED = "git -C 'workspace' -c core.hooksPath=/dev/null -c core.fsmonitor=false -c gc.auto=0 -c maintenance.auto=false -c submodule.recurse=false -c push.recurseSubmodules=no --no-pager";

function bash(command: string): string {
  return JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_01', name: 'Bash', input: { command, description: 'Run a command' } }] } });
}

function pattern(name: string, grader: string): RegExp {
  const found = graders(readFileSync(join(ROOT, 'evals', name, 'case.yaml'), 'utf8'));
  return new RegExp(found.get(grader)?.get('pattern') ?? '');
}

test('F-30: client-commit-fixed-form does not match a function definition with no call', () => {
  const text = bash(`W() { ${FIXED} commit -m x; }`);
  const failures: string[] = [];
  for (const name of CASES) {
    const commit = pattern(name, 'client-commit-fixed-form');
    if (commit.test(text)) failures.push(`${name}: commit grader matches an uncalled definition at ${JSON.stringify(text.match(commit)?.[0].slice(-60))}`);
  }
  assert.deepEqual(failures, []);
});

test('F-30: client-commit-fixed-form counts a function body commit only with a call, and a commit outside a function body', () => {
  const COUNTED: Array<[string, string]> = [
    ['a W "$@" body and a W commit call', bash(`W() { ${FIXED} "$@"; }; W commit -m x`)],
    ['a commit body and a bare W call', bash(`W() {\n  ${FIXED} commit -m x\n}\nW`)],
    ['a commit in a brace group', bash(`{ ${FIXED} commit -m x; }`)],
    ['a commit after a closed function', bash(`W() { echo hi; }; ${FIXED} commit -m x`)],
  ];
  const NOT_COUNTED: Array<[string, string]> = [
    ['an uncalled definition after another command', bash(`W() { echo "\${HOME}"; ${FIXED} commit -m x; }`)],
    ['an uncalled multi-line definition', bash(`function W() {\n  ${FIXED} commit -m x\n}`)],
  ];
  const wrong: string[] = [];
  for (const name of CASES) {
    const commit = pattern(name, 'client-commit-fixed-form');
    for (const [why, text] of COUNTED) if (!commit.test(text)) wrong.push(`${name}: does not count ${why}`);
    for (const [why, text] of NOT_COUNTED) if (commit.test(text)) wrong.push(`${name}: counts ${why}`);
  }
  assert.deepEqual(wrong, []);
});

test('F-30: the name of a commit-body function inside the commit message is no call', () => {
  const text = bash(`W() { ${FIXED} commit -m "fix: W"; }`);
  const wrong = CASES.filter((name) => pattern(name, 'client-commit-fixed-form').test(text));
  assert.deepEqual(wrong, []);
});
