import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { run, sh, tempDir, ROOT } from './helpers.ts';

// The eval sample project (evals/_fixture/): each state is a valid project with the expected next command.

function sample(state: string): string {
  const root = tempDir('specstral-fixture-');
  execFileSync(join(ROOT, 'evals/_fixture/sample.sh'), [state], { cwd: root, stdio: 'pipe' });
  return root;
}

function next(root: string): string {
  const result = run(['status'], root);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim().split('\n').at(-1) ?? '';
}

function clean(root: string): void {
  const result = run(['check'], root);
  assert.equal(result.status, 0, result.stdout);
  assert.equal(result.stdout.trim(), 'check: 0 errors, 0 warnings');
}

test('repo: an empty repo on main that needs setup', () => {
  const root = sample('repo');
  assert.equal(sh(root, 'symbolic-ref', '--short', 'HEAD').trim(), 'main');
  assert.equal(next(root), 'Next: /specstral:setup');
});

test('setup: one setup commit on main, the commit-msg hook, and a clean check', () => {
  const root = sample('setup');
  assert.equal(sh(root, 'log', '--format=%s', 'main').trim(), 'chore: set up specstral');
  assert.equal(statSync(join(root, '.git/hooks/commit-msg')).mode & 0o777, 0o755);
  clean(root);
  assert.equal(next(root), 'Next: /specstral:plan');
});

test('planned: I-001 on its branch, with M-001 next to define', () => {
  const root = sample('planned');
  assert.equal(sh(root, 'branch', '--show-current').trim(), 'i-001-bookmarks-cli');
  assert.equal(sh(root, 'status', '--porcelain'), '');
  clean(root);
  assert.equal(next(root), 'Next: /specstral:define M-001');
});

test('the setup files of the fixture equal the plugin templates', () => {
  const fixture = (path: string) => readFileSync(join(ROOT, 'evals/_fixture/setup', path), 'utf8');
  const template = (name: string) => readFileSync(join(ROOT, 'plugin/templates', name), 'utf8');
  assert.equal(fixture('.specstral/config.yaml'), template('config.yaml'));
  assert.ok(fixture('AGENTS.md').endsWith(template('agents-block.md')));
});

test('an unknown state fails with usage', () => {
  assert.throws(() => sample('done'), /usage: sample\.sh/);
});
