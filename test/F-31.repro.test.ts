import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WS_QUICK, WS_QUICK_BRANCH, commitAll, runClient, sh, workspaceUnit, write, wsQuick } from './helpers.ts';

// F-31: a fork URL in branch.<other branch>.remote (as gh pr checkout writes) is refused
// (workspace-config), though the verb never uses that value as a word.
test('F-31 repro: a URL branch.pr-7.remote does not block workspace release', () => {
  const ws = workspaceUnit();
  write(ws.root, WS_QUICK, wsQuick(ws.root).replace('\nstatus: defined\n', '\nstatus: done\nchangelog:\n  - "Fixed: x."\n'));
  commitAll(ws.root, 'docs: record the typo fix');
  sh(ws.client, 'switch', '-c', WS_QUICK_BRANCH);
  sh(ws.client, 'remote', 'add', 'origin', 'https://github.com/acme/shop.git');
  sh(ws.client, 'config', 'branch.pr-7.remote', 'https://github.com/forker/shop.git');
  sh(ws.client, 'config', 'branch.pr-7.merge', 'refs/heads/feature');
  const result = runClient(['workspace', 'release', 'Q-001'], ws.root, ws.client);
  assert.equal(result.status, 0, `exit ${result.status}:\n${result.stdout}${result.stderr}`);
});
