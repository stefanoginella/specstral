import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, read, sh, tempDir, write } from './helpers.ts';

// Q-037.AC-01: the eval suite driver finds an --out folder in evals/ by its place on disk, not by its
// path text, and a command that runs no case still takes one. The driver runs in a sandbox copy with
// the eval case a, and a stub `claude` writes `start` to claude.log.
function sandbox(): string {
  const dir = tempDir('specstral-out-');
  mkdirSync(join(dir, 'scripts'));
  for (const f of ['eval-suite.ts', 'eval-reach.ts', 'build.ts']) copyFileSync(join(ROOT, 'scripts', f), join(dir, 'scripts', f));
  copyFileSync(join(ROOT, 'package.json'), join(dir, 'package.json'));
  symlinkSync(join(ROOT, 'node_modules'), join(dir, 'node_modules'));
  write(dir, 'evals/a/case.yaml', 'name: a\n');
  write(dir, 'evals/_fixture/sample.sh', '');
  write(dir, 'evals/results/old/a/aggregate-result.json', JSON.stringify({ costUsd: 0.5, cases: [{ name: 'a', arms: { with: [{ score: 1 }] }, aggregates: { score: 1 } }] }));
  write(dir, 'stub/claude', `#!/bin/sh\necho start >> '${join(dir, 'claude.log')}'\n`);
  chmodSync(join(dir, 'stub/claude'), 0o755);
  return dir;
}

function driver(dir: string, args: string[]) {
  const env = { ...process.env, PATH: `${join(dir, 'stub')}:${process.env.PATH ?? ''}` };
  const result = spawnSync(process.execPath, [join(dir, 'scripts/eval-suite.ts'), ...args], { cwd: dir, encoding: 'utf8', env, timeout: 60_000 });
  return { ...result, started: existsSync(join(dir, 'claude.log')) ? read(dir, 'claude.log') : '' };
}

const RUN = ['--cap', '100', '--runs', '1', 'a'];

for (const target of ['evals', 'evals/results']) {
  test(`a run with --out in a symbolic link to ${target} starts no case and names eval-results/<run>`, () => {
    const dir = sandbox();
    symlinkSync(join(dir, target), join(dir, 'link'));
    const result = driver(dir, ['--out', 'link/x', ...RUN]);
    assert.equal(result.started, '', 'a case started');
    assert.equal(result.status, 2, `${result.stdout}${result.stderr}`);
    assert.ok(result.stderr.includes('eval-results/<run>'), result.stderr);
  });
}

test('a run with --out Evals/x starts no case where Evals is evals on disk, and starts its case where Evals is another folder', () => {
  const dir = sandbox();
  const ignoresCase = existsSync(join(dir, 'Evals'));
  const result = driver(dir, ['--out', 'Evals/x', ...RUN]);
  const expected = ignoresCase ? { started: '', status: 2 } : { started: 'start\n', status: 0 };
  assert.deepEqual({ started: result.started, status: result.status }, expected, `${result.stdout}${result.stderr}`);
});

test('--summary reads a result folder in evals/', () => {
  const result = driver(sandbox(), ['--out', 'evals/results/old', '--summary']);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^cases 1, below 0\.8: none, sum \$0\.50$/m);
});

test('--reach <base> --dry-run with an --out folder in evals/ prints the reached case and starts none', () => {
  const dir = sandbox();
  sh(dir, 'init', '-q');
  sh(dir, 'add', 'evals');
  sh(dir, '-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'test: cases');
  write(dir, 'evals/a/case.yaml', 'name: a\nprompt: changed\n');
  const result = driver(dir, ['--out', 'evals/results/old', '--reach', 'HEAD', '--dry-run']);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^a .*\nreach: 1 cases since HEAD/m);
  assert.equal(result.started, '', 'a case started');
});
