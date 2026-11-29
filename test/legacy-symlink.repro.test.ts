import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, symlinkSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { runClient, tempDir, workspaceUnit, write } from './helpers.ts';

// F-03: a symlinked .git/remotes makes set and check walk and print the file names of a folder
// outside the client git dir, at any depth.
test('F-03 repro: a symlinked .git/remotes prints no file name of the folder it points to', () => {
  const ws = workspaceUnit();
  const home = tempDir('specstral-home-');
  write(home, '.ssh/id_ed25519-PRIVATE-NAME', 'key');
  write(home, 'Documents/deep/a/b/c/tax-return-2026-SECRET.pdf', 'x');
  rmSync(join(ws.client, '.git/remotes'), { recursive: true, force: true });
  symlinkSync(home, join(ws.client, '.git/remotes'));
  const set = runClient(['set', 'M-001', 'building'], ws.root, ws.client);
  const check = runClient(['check', 'M-001'], ws.root, ws.client);
  const output = set.stderr + set.stdout + check.stdout + check.stderr;
  console.log(set.stderr);
  for (const name of ['id_ed25519-PRIVATE-NAME', 'tax-return-2026-SECRET.pdf']) {
    assert.ok(!output.includes(name), `the output shows ${name}:\n${output}`);
  }
});
