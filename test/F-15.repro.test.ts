import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WS_QUICK, WS_QUICK_BRANCH, commitAll, runClient, sh, workspaceUnit, write, wsQuick } from './helpers.ts';

// F-15: branch.<client branch>.remote with shell syntax must never become a word of the release.
// Since D-19 (F-31) the value is not refused: the verb ignores a value that names no remote, never
// prints it, and the remote fact is the checked remote, origin here.
test('F-15 repro: a branch.<b>.remote with shell syntax is never printed or used, and the remote fact is origin', () => {
  const ws = workspaceUnit();
  write(ws.root, WS_QUICK, wsQuick(ws.root).replace('\nstatus: defined\n', '\nstatus: done\nchangelog:\n  - "Fixed: x."\n'));
  commitAll(ws.root, 'docs: record the typo fix');
  sh(ws.client, 'switch', '-c', WS_QUICK_BRANCH);
  sh(ws.client, 'remote', 'add', 'origin', 'https://gitlab.example.com/acme/shop.git');
  const bad = 'origin;touch${IFS}/tmp/x';
  sh(ws.client, 'config', `branch.${WS_QUICK_BRANCH}.remote`, bad);
  assert.equal(sh(ws.client, 'config', '--get', `branch.${WS_QUICK_BRANCH}.remote`).trim(), bad);
  const result = runClient(['workspace', 'release', 'Q-001'], ws.root, ws.client);
  assert.equal(result.status, 0, `exit ${result.status}:\n${result.stdout}${result.stderr}`);
  assert.match(result.stdout, /\nremote: other origin\n/);
  assert.doesNotMatch(result.stdout + result.stderr, /touch/);
});
