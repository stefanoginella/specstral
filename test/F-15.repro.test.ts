import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WS_QUICK, WS_QUICK_BRANCH, commitAll, runClient, sh, workspaceUnit, write, wsQuick } from './helpers.ts';

// F-15: branch.<client branch>.remote with shell syntax passes the workspace-config refusal, while
// release-workspace.md:3 takes <remote> from its raw value.
test('F-15 repro: a branch.<b>.remote with shell syntax is refused (workspace-config)', () => {
  const ws = workspaceUnit();
  write(ws.root, WS_QUICK, wsQuick(ws.root).replace('\nstatus: defined\n', '\nstatus: done\nchangelog:\n  - "Fixed: x."\n'));
  commitAll(ws.root, 'docs: record the typo fix');
  sh(ws.client, 'switch', '-c', WS_QUICK_BRANCH);
  sh(ws.client, 'remote', 'add', 'origin', 'https://gitlab.example.com/acme/shop.git');
  const bad = 'origin;touch${IFS}/tmp/x';
  sh(ws.client, 'config', `branch.${WS_QUICK_BRANCH}.remote`, bad);
  assert.equal(sh(ws.client, 'config', '--get', `branch.${WS_QUICK_BRANCH}.remote`).trim(), bad);
  const result = runClient(['workspace', 'release', 'Q-001'], ws.root, ws.client);
  assert.equal(result.status, 1, `expected a workspace-config refusal, got exit ${result.status}:\n${result.stdout}${result.stderr}`);
});
