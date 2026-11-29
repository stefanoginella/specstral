import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, symlinkSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { runClient, sh, tempDir, workspaceUnit, write } from './helpers.ts';

// M-023 F-12, D-05, D-06: the items of the legacy remote check and the fixes that they print.

const items = (stderr: string) => stderr.split('\n').slice(1).filter((l) => l !== '' && !/ Next: /.test(l));
const setBuilding = (root: string, client: string) => runClient(['set', 'M-001', 'building'], root, client);

test('M-023 F-12: the legacy remote file fix adds the remote before it removes the file, so a failed add keeps the file', () => {
  const ws = workspaceUnit();
  sh(ws.client, 'config', 'remote.origin.url', 'https://github.com/acme/shop.git');
  write(ws.client, '.git/remotes/origin', 'URL: https://github.com/acme/old.git\n');
  const set = setBuilding(ws.root, ws.client);
  const fix = "git -C 'workspace' remote add origin <url> && rm workspace/.git/remotes/origin";
  assert.deepEqual(items(set.stderr), [`the legacy remote file workspace/.git/remotes/origin: ${fix}`], set.stderr);
  // The remote exists, so the add fails, and the file keeps its URL.
  const ran = spawnSync('sh', ['-c', fix.replace('<url>', 'https://github.com/acme/old.git')], { cwd: ws.root, encoding: 'utf8' });
  assert.notEqual(ran.status, 0);
  assert.ok(existsSync(join(ws.client, '.git/remotes/origin')), 'the failed add lost the legacy remote file');
});

test('M-023 D-05: a symlinked legacy remote folder is one item whose fix removes only the link; a subfolder is not refused, and a symlink right in the folder is', () => {
  const ws = workspaceUnit();
  const outside = tempDir('specstral-outside-');
  write(outside, 'origin', 'URL: https://github.com/acme/shop.git\n');
  rmSync(join(ws.client, '.git/remotes'), { recursive: true, force: true });
  symlinkSync(outside, join(ws.client, '.git/remotes'));
  mkdirSync(join(ws.client, '.git/branches/sub'), { recursive: true });
  write(ws.client, '.git/branches/sub/deep', 'https://github.com/acme/deep.git\n');
  symlinkSync(join(outside, 'origin'), join(ws.client, '.git/branches/up'));
  const set = setBuilding(ws.root, ws.client);
  assert.deepEqual(items(set.stderr), [
    'the legacy remote folder workspace/.git/remotes, a symlink: rm workspace/.git/remotes',
    "the legacy remote file workspace/.git/branches/up: git -C 'workspace' remote add up <url> && rm workspace/.git/branches/up",
  ], set.stderr);
  const ran = spawnSync('sh', ['-c', 'rm workspace/.git/remotes'], { cwd: ws.root, encoding: 'utf8' });
  assert.equal(ran.status, 0, ran.stderr);
  assert.ok(existsSync(join(outside, 'origin')), 'the fix removed a file outside the client git dir');
});
