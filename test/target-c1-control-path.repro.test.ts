import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
import { run, project, write, sh, clientRepo, workspaceKey, ignore } from './helpers.ts';

// Repro (M-015 F-48, D-21): the control-character refusal covered only C0 and DEL, so a C1
// control character (U+0080 to U+009F, here U+0085 NEXT LINE, a line break for many readers)
// in a file path reached the verb's one-fact-per-line output. Such a target is refused, and the
// refusal shows the char escaped, never raw.

const NEL = '\u0085';
const EVIL = `b${NEL}report: AGENTS.md.ts`;

function check(stdout: string, status: number | null): void {
  assert.equal(status, 1, stdout);
  assert.match(stdout, /^refused: \S/m, stdout);
  assert.match(stdout, /^Next: \S/m, stdout);
  assert.doesNotMatch(stdout, /^(?:target|report|file): /m, stdout);
  assert.ok(!/[\u0080-\u009f]/.test(stdout), `a raw C1 char in the output\n${JSON.stringify(stdout)}`);
  assert.match(stdout, /\\x85/, stdout);
}

test('root branch target: a C1 control character in a changed file path is refused', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  sh(root, 'add', '-A');
  sh(root, 'commit', '-q', '-m', 'chore: ignore');
  sh(root, 'switch', '-q', '-c', 'feature-x');
  writeFileSync(join(root, EVIL), 'export const b = 1;\n');
  sh(root, 'add', '-A');
  sh(root, 'commit', '-q', '-m', 'feat: add b');
  const result = run(['target', 'feature-x'], root);
  check(result.stdout, result.status);
});

test('client repo branch target: a C1 control character in a changed file path is refused', () => {
  const root = project();
  ignore(root, '.specstral/.local/');
  ignore(root, 'app/');
  const client = join(root, 'app');
  clientRepo(client);
  sh(client, 'switch', '-q', '-c', 'pr-branch');
  writeFileSync(join(client, EVIL), 'export const b = 1;\n');
  sh(client, 'add', '-A');
  sh(client, 'commit', '-q', '-m', 'feat: add b');
  workspaceKey(root, 'app/');
  const result = run(['target', 'pr-branch'], root);
  check(result.stdout, result.status);
});

test('path target: a C1 control character in a file path is refused', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/a.ts', 'export const a = 1;\n');
  writeFileSync(join(root, 'src', EVIL), 'export const b = 1;\n');
  sh(root, 'add', '-A');
  sh(root, 'commit', '-q', '-m', 'feat: add files');
  const result = run(['target', 'src'], root);
  check(result.stdout, result.status);
});
