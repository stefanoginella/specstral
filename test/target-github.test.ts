import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { run, project, write, sh, commitAll, clientRepo, workspaceKey, ignore, ghStub } from './helpers.ts';

// The `github:` line of `specstral target` (M-015 D-19, .specstral/architecture/adhoc-review.md
// ## Verb output): the repo that gh reads for a PR, so that the review reads the PR title and body
// with `gh pr view -R` and runs no git command in the client repo (M-015.AC-05: the PR intent).

test('M-015.AC-05: a #<n> PR in the client repo prints the GitHub repo that gh reads', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  workspaceKey(root, 'workspace/');
  commitAll(root, 'chore: add the workspace');
  ignore(root, '/workspace/');
  const client = join(root, 'workspace');
  clientRepo(client);
  const base = sh(client, 'rev-parse', 'HEAD').trim();
  write(client, 'src/avg.ts', 'export const avg = (xs: number[]) => xs.length;\n');
  sh(client, 'add', '-A');
  sh(client, 'commit', '-q', '-m', 'feat: add the average');
  const head = sh(client, 'rev-parse', 'HEAD').trim();
  sh(client, 'remote', 'add', 'origin', 'https://github.com/o/client.git');
  const gh = ghStub();
  gh.answer({ number: 3, baseRefOid: base, headRefOid: head, baseRefName: 'main', headRefName: 'feature-y', state: 'OPEN', title: 'Add the average', body: 'Adds avg.', url: 'https://github.com/o/client/pull/3' });
  const result = run(['target', '#3'], root, gh.env);
  assert.deepEqual(result.stdout.split('\n').filter((l) => l.startsWith('github: ')), ['github: o/client'], result.stdout + result.stderr);
});

// The root: main, and feature-x one commit past it; the PR is feature-x into main.
function rootPr(): { root: string; base: string; head: string } {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/list.ts', 'export const list = 1;\n');
  commitAll(root, 'feat: add list');
  const base = sh(root, 'rev-parse', 'HEAD').trim();
  sh(root, 'switch', '-q', '-c', 'feature-x');
  write(root, 'src/tags.ts', 'export const tags = 1;\n');
  commitAll(root, 'feat: add tags');
  const head = sh(root, 'rev-parse', 'HEAD').trim();
  sh(root, 'switch', '-q', 'main');
  return { root, base, head };
}

test('M-015.AC-05: a #<n> PR in the root prints the GitHub repo of the remote that gh reads', () => {
  const { root, base, head } = rootPr();
  sh(root, 'remote', 'add', 'origin', 'https://github.com/o/fork.git');
  sh(root, 'remote', 'add', 'upstream', 'git@github.com:o/r.git');
  const gh = ghStub();
  gh.answer({ number: 7, baseRefOid: base, headRefOid: head, baseRefName: 'main', headRefName: 'feature-x', state: 'OPEN', title: 'Add tags', body: '', url: 'https://github.com/o/r/pull/7' });
  const result = run(['target', '#7'], root, gh.env);
  assert.deepEqual(result.stdout.split('\n').filter((l) => l.startsWith('github: ')), ['github: o/r'], result.stdout + result.stderr);
});

test('M-015.AC-05: a PR URL prints the GitHub repo that the URL names', () => {
  const { root, base, head } = rootPr();
  sh(root, 'remote', 'add', 'origin', 'https://github.com/o/r.git');
  const gh = ghStub();
  gh.answer({ number: 7, baseRefOid: base, headRefOid: head, baseRefName: 'main', headRefName: 'feature-x', state: 'OPEN', title: 'Add tags', body: '', url: 'https://github.com/acme/shop/pull/7' });
  const result = run(['target', 'https://github.com/acme/shop/pull/7'], root, gh.env);
  assert.deepEqual(result.stdout.split('\n').filter((l) => l.startsWith('github: ')), ['github: acme/shop'], result.stdout + result.stderr);
});
