import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { run, project, write, sh, commitAll, ghStub, tempDir, clientRepo, workspaceKey, ignore } from './helpers.ts';

// Repro (M-015 F-01, D-21): the PR refusal's Next: line put the PR's base branch name from gh and
// the remote name into a shell command unquoted, and the review skill runs that line in the root;
// the client form also put the workspace path there. A name outside A-Z a-z 0-9 . _ / - gets no
// fetch command: no Next: command holds it, and a command that the line still prints runs no
// injected code.

// A git on PATH that does nothing, so an extracted command runs no fetch and no network.
function fakeGit(): Record<string, string> {
  const dir = tempDir('specstral-fakegit-');
  mkdirSync(join(dir, 'bin'));
  writeFileSync(join(dir, 'bin/git'), '#!/bin/sh\nexit 0\n');
  chmodSync(join(dir, 'bin/git'), 0o755);
  return { PATH: `${join(dir, 'bin')}:${process.env.PATH ?? ''}` };
}

function refusal(baseRefName: string, remoteName = 'upstream'): { root: string; next: string; out: string } {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/list.ts', 'export const list = 1;\n');
  commitAll(root, 'feat: add list');
  const main = sh(root, 'rev-parse', 'HEAD').trim();
  sh(root, 'remote', 'add', remoteName, 'git@github.com:o/r.git');
  const gh = ghStub();
  gh.answer({ number: 7, baseRefOid: main, headRefOid: 'f'.repeat(40), baseRefName, headRefName: 'feature-x', state: 'OPEN', title: 't', body: '', url: 'https://github.com/o/r/pull/7' });
  const result = run(['target', '#7'], root, gh.env);
  const out = result.stdout + result.stderr;
  assert.equal(result.status, 1, out);
  assert.match(out, /^refused: \S/m, out);
  const next = /^Next: (.*)$/m.exec(out)?.[1] ?? '';
  assert.notEqual(next, '', out);
  return { root, next, out };
}

// Each git command of a Next: line, run by sh as the session would run it.
function runCommands(root: string, next: string): string {
  let stderr = '';
  for (const m of next.matchAll(/\bgit\b.*?(?= \(|, then|$)/g)) {
    stderr += spawnSync('sh', ['-c', m[0]], { cwd: root, encoding: 'utf8', env: { ...process.env, ...fakeGit() } }).stderr;
  }
  return stderr;
}

for (const [name, marker] of [['main;touch${IFS}pwned', 'pwned'], ['a$(touch${IFS}pwned2)', 'pwned2']] as const) {
  test(`repro: a base branch named ${name} gets no fetch command that runs code`, () => {
    // git accepts the name as a branch name.
    assert.equal(spawnSync('git', ['check-ref-format', '--branch', name]).status, 0);
    const { root, next, out } = refusal(name);
    assert.ok(!next.includes(name), `the Next: line holds the unsafe name: ${next}\n${out}`);
    const stderr = runCommands(root, next);
    assert.equal(existsSync(join(root, marker)), false, `the shell ran injected code: ${marker} exists after: ${next}\n${out}${stderr}`);
  });
}

test('repro: a remote named up;touch${IFS}pwned3 gets no fetch command that runs code', () => {
  const name = 'up;touch${IFS}pwned3';
  const { root, next, out } = refusal('main', name);
  assert.ok(!next.includes(name), `the Next: line holds the unsafe name: ${next}\n${out}`);
  const stderr = runCommands(root, next);
  assert.equal(existsSync(join(root, 'pwned3')), false, `the shell ran injected code: pwned3 exists after: ${next}\n${out}${stderr}`);
});

test('repro: a workspace path named app;touch${IFS}pwned4 gets no fetch command that runs code', () => {
  const name = 'app;touch${IFS}pwned4';
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  workspaceKey(root, `${name}/`);
  commitAll(root, 'chore: add the workspace');
  ignore(root, `/${name}/`);
  const client = join(root, name);
  clientRepo(client);
  const main = sh(client, 'rev-parse', 'HEAD').trim();
  sh(client, 'remote', 'add', 'origin', 'https://github.com/o/client.git');
  const gh = ghStub();
  gh.answer({ number: 3, baseRefOid: main, headRefOid: 'e'.repeat(40), baseRefName: 'main', headRefName: 'feature-y', state: 'OPEN', title: 't', body: '', url: 'https://github.com/o/client/pull/3' });
  const result = run(['target', '#3'], root, gh.env);
  const out = result.stdout + result.stderr;
  assert.equal(result.status, 1, out);
  assert.match(out, /^refused: \S/m, out);
  const next = /^Next: (.*)$/m.exec(out)?.[1] ?? '';
  assert.ok(!next.includes(name), `the Next: line holds the unsafe name: ${next}\n${out}`);
  const stderr = runCommands(root, next);
  assert.equal(existsSync(join(root, 'pwned4')), false, `the shell ran injected code: pwned4 exists after: ${next}\n${out}${stderr}`);
});
