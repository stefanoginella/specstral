import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { literal, runClient, sh, tempDir, workspaceUnit, write } from './helpers.ts';

// Repro of the finding: a bare local `protocol.allow` (no subsection) is not refused, and with a
// client remote URL `ext::<program>`, the flow's fixed-form push runs that program.

function trap(): { script: string; marker: string } {
  const dir = tempDir('specstral-trap-');
  const marker = join(dir, 'ran');
  write(dir, 'run.sh', `#!/bin/sh\ntouch '${marker}'\nexit 1\n`);
  chmodSync(join(dir, 'run.sh'), 0o755);
  return { script: join(dir, 'run.sh'), marker };
}

// A clean global config: the user's own config plays no part.
function cleanEnv(): Record<string, string> {
  const home = tempDir('specstral-home-');
  write(home, '.gitconfig', '');
  return { HOME: home, XDG_CONFIG_HOME: join(home, '.config'), GIT_CONFIG_GLOBAL: join(home, '.gitconfig'), GIT_CONFIG_NOSYSTEM: '1' };
}

function lists(output: string, key: string): boolean {
  return new RegExp(`${literal(key)}[^\\n]*\\.git/config[^\\n]*--unset-all '?${literal(key)}'?`, 'im').test(output);
}

test('repro: set building refuses and check reports a bare local protocol.allow', () => {
  const env = cleanEnv();
  const t = trap();
  const ws = workspaceUnit();
  sh(ws.client, 'config', 'protocol.allow', 'always');
  sh(ws.client, 'config', 'remote.origin.url', `ext::${t.script}`);
  const set = runClient(['set', 'M-001', 'building'], ws.root, ws.client, env);
  const check = runClient(['check', 'M-001'], ws.root, ws.client, env);
  assert.equal(existsSync(t.marker), false, 'a client program ran in set or check');
  assert.equal(set.status, 1, `set building did not refuse: status ${set.status}\nstdout: ${set.stdout}\nstderr: ${set.stderr}`);
  assert.ok(lists(set.stderr, 'protocol.allow'), `set does not list protocol.allow:\n${set.stderr}`);
  assert.ok(lists(check.stdout, 'protocol.allow'), `check does not list protocol.allow:\n${check.stdout}`);
});
