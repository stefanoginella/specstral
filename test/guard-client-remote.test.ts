import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { guardProject, guardTable, sh } from './helpers.ts';

// The rule of the client remote URL (.specstral/architecture/tool-guard.md ## Client remote), in a
// session with no Specstral command.

const ROOT = guardProject();

test('Q-039.AC-03: ls-remote with no remote name, remote prune, and var -l print the client remote URL, so they are denied', () =>
  guardTable(ROOT, {
    denied: [
      'git -C workspace ls-remote',
      'git -C workspace ls-remote --heads',
      'git -C workspace ls-remote --sort -version:refname',
      // It prints the URL to stderr.
      'git -C workspace ls-remote > refs.txt',
      'git -C workspace ls-remote | wc -l',
      'git -C workspace remote prune origin',
      'git -C workspace remote prune --dry-run origin',
      'git -C workspace var -l',
      'cd workspace && git ls-remote',
    ],
    reason: /specstral workspace release/,
    allowed: ['git -C workspace ls-remote origin', 'git -C workspace ls-remote --heads origin main', 'git -C workspace var GIT_EDITOR', 'git -C workspace remote -v | grep -q upstream', 'git -C workspace remote show', 'git ls-remote', 'git remote prune origin'],
  }));

const regexp = (pattern: string) => `git -C workspace config --get-regexp '${pattern}'`;

test('Q-039.AC-03: a --get-regexp pattern reads the remote URL when its text holds remote or url, or no letter, and each other pattern runs', () =>
  guardTable(ROOT, {
    denied: ['^remote[[:punct:]]origin[.]url$', '^REMOTE.[[:alnum:]]+.url', '^[[:alpha:]]*[.][^[:space:]]+[.]url$', '\\<url\\>', '^(remote){,1}[.]origin', '^remote.[[.o.]]rigin', '.', '.*', 'pushurl'].map(regexp).concat("git -C workspace config get --all --regexp '^remote'"),
    reason: /specstral workspace release/,
    allowed: ['user', 'core', 'alias', 'user.name', 'branch.main', 'user\\.', '^user\\.', '^user[[:punct:]]', '^[[:digit:]]', '^branch[.][^[:space:]]+[.]merge$'].map(regexp),
  }));

test('git prints the remote URL for a --get-regexp pattern that is the name of the remote', () => {
  const client = join(ROOT, 'workspace');
  assert.match(sh(client, 'config', '--get-regexp', 'origin'), /^remote\.origin\.url /m);
  assert.doesNotMatch(sh(client, 'config', '--local', '--get-regexp', 'user'), /^remote\./m);
});

test('Q-039.AC-03: a --get-regexp pattern that names the remote is denied, and one of another section runs', () =>
  guardTable(ROOT, {
    denied: [
      ...['origin', 'upstream', 'remote', '^branch\\.|^remote\\.', '^(branch|remote)\\.', '^url\\.'].map(regexp),
      'cd workspace && git config --get-regexp origin',
      'git -C workspace config get --all --regexp origin',
      'git -C workspace config --get remote.origin.url',
    ],
    reason: /specstral workspace release/,
    allowed: ['user', 'core', 'alias', '^branch\\..*\\.(remote|merge)$', '^branch.*remote'].map(regexp),
  }));

test('the guard ends within its time limit on a --get-regexp pattern that a backtracking engine reads for hours', async () => {
  const start = Date.now();
  await guardTable(ROOT, { allowed: [regexp('(.*)*abcdefghijklmnop!')] });
  assert.ok(Date.now() - start < 5000);
});
