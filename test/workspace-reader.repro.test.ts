import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { clientRepo, ignore, project, read, run, workspaceKey, write } from './helpers.ts';

// M-014 F-13, F-14, F-15, F-26: the workspace reader names what it cannot read, never a state it
// did not see (.specstral/architecture/workspace.md ## CLI).

function lines(root: string): string[] {
  const result = run(['status'], root);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim().split('\n');
}

test('F-13: a failed git status in the client repo does not print clean', () => {
  const root = project();
  workspaceKey(root, 'workspace/');
  ignore(root, '/workspace/');
  clientRepo(join(root, 'workspace'));
  write(root, 'workspace/.git/index', 'not an index');
  const line = lines(root)[1] ?? '';
  assert.match(line, /^Workspace workspace\/: branch main, changed files unknown/);
  assert.doesNotMatch(line, /clean/);
});

test('F-14: a fatal git check-ignore in the root is not "not ignored by the root"', () => {
  const root = project(undefined, { git: false });
  workspaceKey(root, 'workspace/');
  clientRepo(join(root, 'workspace'));
  const line = lines(root)[1] ?? '';
  assert.match(line, /^Workspace workspace\/: git check-ignore failed in the root: /);
  assert.doesNotMatch(line, /not ignored by the root/);
});

test('F-15: a list value prints the raw text of the key line', () => {
  const root = project();
  workspaceKey(root, '[a, b]');
  assert.equal(lines(root)[1], 'Workspace [a, b]: invalid path: not a single value');
  write(root, '.specstral/config.yaml', `${read(root, '.specstral/config.yaml').replace('workspace: [a, b]\n', '')}workspace:\n  - a\n`);
  assert.equal(lines(root)[1], 'Workspace - a: invalid path: not a single value');
});

test('F-26: a workspace value that the parser rejects is a problem, not workspace mode off', () => {
  const root = project();
  workspaceKey(root, 'workspace/ # the client app');
  ignore(root, '/workspace/');
  clientRepo(join(root, 'workspace'));
  const status = lines(root);
  assert.match(status[1] ?? '', /^Workspace workspace\/ # the client app: invalid path: .*" #"/);
  assert.equal(status.at(-1), 'Next: /specstral:setup');
  const check = run(['check'], root);
  assert.match(check.stdout, /^error \S+config\.yaml:\d+ workspace: .*Next: \/specstral:setup/m);
});
