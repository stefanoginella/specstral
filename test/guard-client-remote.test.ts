import { test } from 'node:test';
import { guardProject, guardTable } from './helpers.ts';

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
