import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { run, project, write, sh, commitAll, clientRepo, workspaceKey, ignore } from './helpers.ts';

// 20 numbered lines; line 10 holds the shell characters a grep quote would break on.
const SOURCE = Array.from({ length: 20 }, (_, i) => (i === 9 ? `const cmd = 'rm' + $(echo x); // line 10` : `line ${i + 1} text`)).join('\n');

function quote(root: string, input: string) {
  return run(['quote'], root, {}, input);
}

test('an exact quote up to 5 lines off is found', () => {
  const root = project();
  write(root, 'src/a.ts', SOURCE);
  const result = quote(root, 'src/a.ts:7 line 4 text\nsrc/a.ts:15 line 18 text\n');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, 'quote: 2 found, 0 not found\n');
});

test('a quote 6 lines off is a miss: exit 1 and one line per miss', () => {
  const root = project();
  write(root, 'src/a.ts', SOURCE);
  const result = quote(root, 'src/a.ts:10 line 4 text\nsrc/a.ts:4 line 4 text\n');
  assert.equal(result.status, 1);
  assert.equal(result.stdout, 'quote not found: src/a.ts:10\nquote: 1 found, 1 not found\n');
});

test("a quote with ' and $( is found", () => {
  const root = project();
  write(root, 'src/a.ts', SOURCE);
  const result = quote(root, "src/a.ts:10 'rm' + $(echo x);\n");
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, 'quote: 1 found, 0 not found\n');
});

test('<base>:<file>:<line> reads the file at that commit', () => {
  const root = project();
  write(root, 'src/a.ts', SOURCE);
  commitAll(root, 'feat: add a');
  const base = sh(root, 'rev-parse', '--short', 'HEAD').trim();
  write(root, 'src/a.ts', 'all new\n');
  commitAll(root, 'feat: rewrite a');
  const result = quote(root, `${base}:src/a.ts:3 line 3 text\nsrc/a.ts:3 line 3 text\n`);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, 'quote not found: src/a.ts:3\nquote: 1 found, 1 not found\n');
});

test('a missing file is a miss', () => {
  const root = project();
  const result = quote(root, 'src/none.ts:1 anything\n');
  assert.equal(result.status, 1);
  assert.equal(result.stdout, 'quote not found: src/none.ts:1\nquote: 0 found, 1 not found\n');
});

test('a bad line, no lines, or an argument is a usage error with exit 2', () => {
  const root = project();
  write(root, 'src/a.ts', SOURCE);
  for (const [args, input] of [[['quote'], 'src/a.ts:1 line 1 text\nsrc/a.ts line 2\n'], [['quote'], '\n'], [['quote', 'x'], 'src/a.ts:1 line 1 text\n']] as const) {
    const result = run([...args], root, {}, input);
    assert.equal(result.status, 2, result.stdout);
    assert.match(result.stderr, /^usage: /);
    assert.equal(result.stdout, '');
  }
});

test('a path outside the repo, a folder, and a base that is not a hash are misses; a run from a subfolder reads from the repo root', () => {
  const root = project();
  write(root, 'src/a.ts', SOURCE);
  write(root, 'docs/readme.md', 'docs\n');
  const outside = quote(root, '../outside.txt:1 anything\nsrc:1 anything\nHEAD~1:src/a.ts:3 line 3 text\n');
  assert.equal(outside.status, 1);
  assert.equal(outside.stdout, 'quote not found: ../outside.txt:1\nquote not found: src:1\nquote not found: HEAD~1:src/a.ts:3\nquote: 0 found, 3 not found\n');
  const sub = run(['quote'], join(root, 'docs'), {}, 'src/a.ts:3 line 3 text\n');
  assert.equal(sub.status, 0, sub.stderr);
});

// Workspace mode (M-014): the root tracked workspace/a.ts once (rootBase), then ignored the folder;
// the client repo there has 2 commits: the first adds a.ts, the second removes its line 3.
function workspaceQuotes() {
  const root = project();
  write(root, 'workspace/a.ts', SOURCE);
  commitAll(root, 'feat: add a');
  const rootBase = sh(root, 'rev-parse', '--short', 'HEAD').trim();
  sh(root, 'rm', '-r', '-q', '--cached', 'workspace');
  write(root, '.gitignore', 'workspace/\n');
  workspaceKey(root, 'workspace/');
  commitAll(root, 'chore: move a to the client repo');
  const client = join(root, 'workspace');
  clientRepo(client, false);
  commitAll(client, 'feat: add a');
  const first = sh(client, 'rev-parse', '--short', 'HEAD').trim();
  write(client, 'a.ts', SOURCE.split('\n').filter((l) => l !== 'line 3 text').join('\n'));
  commitAll(client, 'refactor: drop line 3');
  const second = sh(client, 'rev-parse', '--short', 'HEAD').trim();
  return { root, rootBase, first, second };
}

test('M-014.AC-03: a quote of a client-repo file in the working tree is found, and a quote not in it is a miss', () => {
  const { root } = workspaceQuotes();
  const result = quote(root, 'workspace/a.ts:7 line 8 text\nworkspace/a.ts:3 line 3 text\nworkspace/a.ts:7 no such text\n');
  assert.equal(result.status, 1);
  assert.equal(result.stdout, 'quote not found: workspace/a.ts:3\nquote not found: workspace/a.ts:7\nquote: 1 found, 2 not found\n');
});

test('M-014.AC-03: <base>:<file>:<line> under the workspace path reads the file at that client commit', () => {
  const { root, first, second } = workspaceQuotes();
  const found = quote(root, `${first}:workspace/a.ts:3 line 3 text\n`);
  assert.equal(found.stdout, 'quote: 1 found, 0 not found\n');
  assert.equal(found.status, 0, found.stderr);
  const removed = quote(root, `${first}:workspace/a.ts:3 line 3 text\n${second}:workspace/a.ts:3 line 3 text\n`);
  assert.equal(removed.status, 1);
  assert.equal(removed.stdout, `quote not found: ${second}:workspace/a.ts:3\nquote: 1 found, 1 not found\n`);
});

test('M-014.AC-03: a base that exists only in the root repo is a miss for a path under the workspace', () => {
  const { root, rootBase } = workspaceQuotes();
  assert.equal(sh(root, 'show', `${rootBase}:workspace/a.ts`), SOURCE, 'the root commit holds the file');
  const result = quote(root, `${rootBase}:workspace/a.ts:3 line 3 text\n`);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, `quote not found: ${rootBase}:workspace/a.ts:3\nquote: 0 found, 1 not found\n`);
});

test('M-014.AC-03: in workspace mode, a base quote of a root file, also of a path that only shares the prefix, reads the root commit', () => {
  const { root } = workspaceQuotes();
  write(root, 'src/r.ts', SOURCE);
  write(root, 'workspace-other/a.ts', SOURCE);
  commitAll(root, 'feat: add r and other');
  const base = sh(root, 'rev-parse', '--short', 'HEAD').trim();
  write(root, 'src/r.ts', 'all new\n');
  write(root, 'workspace-other/a.ts', 'all new\n');
  commitAll(root, 'feat: rewrite r and other');
  const result = quote(root, `${base}:src/r.ts:3 line 3 text\n${base}:workspace-other/a.ts:3 line 3 text\n`);
  assert.equal(result.stdout, 'quote: 2 found, 0 not found\n');
  assert.equal(result.status, 0, result.stderr);
});

test('M-014.AC-03: a base quote under a workspace folder that is not a git repo of its own is a miss, not a read of the root repo', () => {
  const root = project();
  write(root, 'src/app.ts', SOURCE);
  commitAll(root, 'feat: add the app');
  const rootBase = sh(root, 'rev-parse', '--short', 'HEAD').trim();
  workspaceKey(root, 'workspace/');
  ignore(root, 'workspace/');
  write(root, 'workspace/src/app.ts', SOURCE);
  assert.equal(sh(root, 'show', `${rootBase}:src/app.ts`), SOURCE, 'the root commit holds src/app.ts');
  const result = quote(root, `${rootBase}:workspace/src/app.ts:3 line 3 text\n`);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, `quote not found: ${rootBase}:workspace/src/app.ts:3\nquote: 0 found, 1 not found\n`);
});
