import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, rmSync, symlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { runClient, tempDir, workspaceUnit, write } from './helpers.ts';

// M-023 F-02 repro: a client .git/remotes (or .git/branches) that is a symlink to a folder outside
// the client git dir; the legacy-file walk follows it and prints an rm fix for each file there.

const items = (stderr: string) => stderr.split('\n').slice(1).filter((l) => l !== '' && !/ Next: /.test(l));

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
  for (const line of items(set.stderr)) {
    const rm = /: (rm .+?) && git -C /.exec(line)?.[1];
    if (!rm) continue;
    // Run only the rm part of the printed fix, from the root, as the user would.
    const ran = spawnSync('sh', ['-c', rm], { cwd: ws.root, encoding: 'utf8' });
    console.log(`ran: ${rm} -> exit ${ran.status}`);
  }
  assert.ok(existsSync(join(outside, 'id_ed25519')), 'the printed fix deleted a file outside the client git dir');
});

test('F-02 repro: a relative symlink .git/branches -> ../../.git (the root repo git dir): an item prints rm of the root .git/config', () => {
  const ws = workspaceUnit();
  rmSync(join(ws.client, '.git/branches'), { recursive: true, force: true });
  symlinkSync('../../.git', join(ws.client, '.git/branches'));
  const set = runClient(['set', 'M-001', 'building'], ws.root, ws.client);
  const config = items(set.stderr).filter((l) => l.includes("rm 'workspace/../.git/config'") || l.includes('rm workspace/../.git/config '));
  console.log(`set exit ${set.status}, ${items(set.stderr).length} items; the root .git/config items:\n${config.join('\n')}`);
  assert.equal(config.length, 0, 'an item prints rm of the root repo .git/config');
});
