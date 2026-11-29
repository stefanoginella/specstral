import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, rmSync, symlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, posix } from 'node:path';
import { runClient, tempDir, workspaceUnit, write } from './helpers.ts';

// M-023 F-02 repro: a client .git/remotes (or .git/branches) that is a symlink to a folder outside
// the client git dir; the legacy-file walk follows it and prints an rm fix for each file there.

const items = (stderr: string) => stderr.split('\n').slice(1).filter((l) => l !== '' && !/ Next: /.test(l));

// Each `rm <word>` part of a printed fix, wherever it stands in the fix (first, or after &&).
const rmParts = (line: string) => [...line.matchAll(/(?:^|: |&& )(rm ((?:'[^']*'|\\.|[^\s'&;|\\])+))/g)].map((m) => ({ command: m[1] ?? '', word: m[2] ?? '' }));

// A shell word without its quotes: 'a'\''b' is a'b.
const unquote = (word: string) => word.replace(/'([^']*)'|\\(.)/g, (_, quoted: string | undefined, escaped: string | undefined) => quoted ?? escaped ?? '');

// The paths an item names: each rm target and each workspace/... word of the line.
const paths = (line: string) => [...rmParts(line).map((p) => unquote(p.word)), ...[...line.matchAll(/(?<![\w./-])workspace\/[^\s:']*/g)].map((m) => m[0])];

const outsideWorkspace = (path: string) => !posix.normalize(path).startsWith('workspace/');

test('F-02 repro: a symlinked .git/remotes to a folder outside the client: the printed rm fix deletes a user file outside the client git dir', () => {
  const ws = workspaceUnit();
  const outside = tempDir('specstral-outside-');
  write(outside, 'id_ed25519', 'PRIVATE KEY\n');
  rmSync(join(ws.client, '.git/remotes'), { recursive: true, force: true });
  symlinkSync(outside, join(ws.client, '.git/remotes'));
  const set = runClient(['set', 'M-001', 'building'], ws.root, ws.client);
  const check = runClient(['check', 'M-001'], ws.root, ws.client);
  console.log(`set exit ${set.status}, stderr:\n${set.stderr}`);
  console.log(`check exit ${check.status}, workspace-config lines:\n${check.stdout.split('\n').filter((l) => l.includes('workspace-config')).join('\n')}`);
  const parts = items(set.stderr).flatMap(rmParts);
  assert.ok(parts.length > 0, 'no item prints an rm fix');
  for (const { command } of parts) {
    // Run only the rm part of the printed fix, from the root, as the user would.
    const ran = spawnSync('sh', ['-c', command], { cwd: ws.root, encoding: 'utf8' });
    console.log(`ran: ${command} -> exit ${ran.status}`);
  }
  assert.ok(existsSync(join(outside, 'id_ed25519')), 'the printed fix deleted a file outside the client git dir');
});

test('F-02 repro: a relative symlink .git/branches -> ../../.git (the root repo git dir): no item names a path outside workspace/', () => {
  const ws = workspaceUnit();
  rmSync(join(ws.client, '.git/branches'), { recursive: true, force: true });
  symlinkSync('../../.git', join(ws.client, '.git/branches'));
  const set = runClient(['set', 'M-001', 'building'], ws.root, ws.client);
  const found = items(set.stderr);
  const outside = found.filter((l) => paths(l).some(outsideWorkspace));
  console.log(`set exit ${set.status}, ${found.length} items; the items that name a path outside workspace/:\n${outside.join('\n')}`);
  assert.ok(found.length > 0, 'no item for the symlinked legacy folder');
  assert.deepEqual(outside, []);
});
