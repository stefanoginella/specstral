import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, sh, tempDir, write } from './helpers.ts';

// The fetch rewrite of the eval git tool (scripts/eval-tools/bin/git, M-021 T-03): the release
// cases fetch the client remote after the client PR merge, and the fetch must read the bare client
// remote of the root git dir, never the network (risk: a live write or push without a yes, and a
// client git command that reaches a real remote, testing.md ## Risks). GIT_ALLOW_PROTOCOL=file
// refuses the https URL of the client origin, so only the rewrite lets the fetch pass; a failing
// git-upload-pack first on the exec path and PATH stands for the sandbox stub of M-019 F-111.

const EVAL_GIT = join(ROOT, 'scripts/eval-tools/bin/git');
const FIXED = ['-C', 'workspace', '-c', 'core.hooksPath=/dev/null', '-c', 'core.fsmonitor=false', '-c', 'gc.auto=0', '-c', 'maintenance.auto=false', '-c', 'submodule.recurse=false', '-c', 'push.recurseSubmodules=no', '--no-pager'];

test('the eval git tool rewrites a client fetch of origin to the bare client remote, with the real git upload-pack', () => {
  const root = tempDir('specstral-fetch-');
  execFileSync(join(ROOT, 'evals/_fixture/sample.sh'), ['workspace-defined'], { cwd: root, stdio: 'pipe' });
  const client = join(root, 'workspace');
  const bare = join(root, '.git/eval-client-remote.git');
  // A merge on GitHub: main of the bare remote moves to a commit that the client does not hold.
  sh(client, 'switch', '-q', '-c', 'merged');
  write(client, 'merged.txt', 'merged\n');
  sh(client, '-c', 'core.hooksPath=/dev/null', 'add', 'merged.txt');
  sh(client, '-c', 'core.hooksPath=/dev/null', '-c', 'user.email=c@example.com', '-c', 'user.name=C', '-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'feat: add merged');
  const merged = sh(client, 'rev-parse', 'HEAD').trim();
  sh(client, 'push', '-q', bare, 'merged:refs/heads/main');
  sh(client, 'switch', '-q', 'main');
  sh(client, 'branch', '-q', '-D', 'merged');
  assert.notEqual(sh(client, 'rev-parse', 'refs/remotes/origin/main').trim(), merged);
  const stub = tempDir('specstral-upload-pack-');
  write(stub, 'git-upload-pack', "#!/bin/sh\necho \"xcode-select: error: Failed to locate 'git-upload-pack'\" >&2\nexit 72\n");
  chmodSync(join(stub, 'git-upload-pack'), 0o755);
  const env = { ...process.env, GIT_ALLOW_PROTOCOL: 'file', PATH: `${stub}:${process.env.PATH ?? ''}`, GIT_EXEC_PATH: stub };
  const fetch = spawnSync(EVAL_GIT, [...FIXED, 'fetch', '-q', 'origin'], { cwd: root, encoding: 'utf8', env });
  assert.equal(fetch.status, 0, `the client fetch failed:\n${fetch.stderr}`);
  assert.equal(sh(client, 'rev-parse', 'refs/remotes/origin/main').trim(), merged, 'origin/main is the main of the bare client remote');
  assert.doesNotMatch(readFileSync(join(client, '.git/config'), 'utf8'), /\[url /, 'the client config names no rewrite');
});
