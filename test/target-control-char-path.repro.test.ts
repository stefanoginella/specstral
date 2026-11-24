import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
import { run, project, write, sh, clientRepo, workspaceKey, ignore } from './helpers.ts';

// Repro (M-015 F-03, D-21): a file path with newlines added lines to the verb's one-fact-per-line
// output (.specstral/architecture/adhoc-review.md ## Verb output): a second report: line, a rigor:
// line for a non-unit target, a forged file: line. A target with such a path is refused, and no
// line of the output comes from the name.

const EVIL = 'b.ts\nreport: AGENTS.md\nrigor: lean (spec)\nfile: notes.md';

function lines(stdout: string, key: string): string[] {
  return stdout.split('\n').filter((l) => l.startsWith(`${key}: `));
}

function check(stdout: string, status: number | null): void {
  assert.equal(status, 1, stdout);
  assert.match(stdout, /^refused: \S/m, stdout);
  assert.match(stdout, /^Next: \S/m, stdout);
  for (const key of ['report', 'rigor', 'file']) assert.deepEqual(lines(stdout, key), [], `${key}: lines\n${stdout}`);
}

test('root branch target: a newline in a changed file path is refused', () => {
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

test('client repo branch target: a newline in a changed file path is refused', () => {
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

test('path target: a newline in a file path is refused', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/a.ts', 'export const a = 1;\n');
  writeFileSync(join(root, 'src', EVIL), 'export const b = 1;\n');
  sh(root, 'add', '-A');
  sh(root, 'commit', '-q', '-m', 'feat: add files');
  const result = run(['target', 'src'], root);
  check(result.stdout, result.status);
});
