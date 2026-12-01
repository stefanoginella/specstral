import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { clientRepo, ignore, project, run, sh, tempDir, workspaceKey, write } from './helpers.ts';

// M-014 F-02: the CLI's git reads of the client repo run no command that the client's git config
// names (core.fsmonitor), so `status` and `quote` run no client code on the host.

function trapped(): { root: string; marker: string } {
  const root = project();
  workspaceKey(root, 'workspace/');
  ignore(root, '/workspace/');
  const client = join(root, 'workspace');
  clientRepo(client);
  const bin = tempDir();
  const marker = join(bin, 'ran');
  write(bin, 'fsmonitor.sh', `#!/bin/sh\ntouch '${marker}'\nexit 1\n`);
  chmodSync(join(bin, 'fsmonitor.sh'), 0o755);
  sh(client, 'config', 'core.fsmonitor', join(bin, 'fsmonitor.sh'));
  return { root, marker };
}

test('status runs no core.fsmonitor command of the client repo', () => {
  const { root, marker } = trapped();
  const result = run(['status'], root);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^Workspace workspace\/: branch main, clean$/m);
  assert.equal(existsSync(marker), false, 'the client fsmonitor command ran');
});

test('quote runs no core.fsmonitor command of the client repo', () => {
  const { root, marker } = trapped();
  const head = sh(join(root, 'workspace'), 'rev-parse', 'HEAD').trim();
  const result = run(['quote'], root, {}, `workspace/src/app.ts:1 export const total\n${head}:workspace/src/app.ts:1 export const total\n`);
  assert.equal(result.stdout, 'quote: 2 found, 0 not found\n', result.stderr);
  assert.equal(existsSync(marker), false, 'the client fsmonitor command ran');
});
