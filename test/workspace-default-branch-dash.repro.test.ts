import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WS_QUICK, WS_QUICK_BRANCH, clientCommit, commitAll, runClient, sh, workspaceUnit, write, wsQuick } from './helpers.ts';

// F-14: a client default branch named --mirror (origin/HEAD target) passes the verb's refusals.
test('F-14: a client default branch that starts with - is refused, never printed as default-branch', () => {
  const ws = workspaceUnit();
  write(ws.root, WS_QUICK, wsQuick(ws.root).replace('\nstatus: defined\n', '\nstatus: done\nchangelog:\n  - "Fixed: the cart label."\n'));
  commitAll(ws.root, 'docs: record the typo fix');
  clientCommit(ws.client, { 'package.json': '{\n  "name": "shop",\n  "version": "1.4.2"\n}\n' }, 'chore: release 1.4.2');
  sh(ws.client, 'tag', 'v1.4.2');
  sh(ws.client, 'switch', '-q', '-c', WS_QUICK_BRANCH);
  clientCommit(ws.client, { 'src/cart.ts': 'x\n' }, 'fix: name the cart');
  sh(ws.client, 'update-ref', 'refs/remotes/origin/--mirror', 'main');
  sh(ws.client, 'symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/--mirror');
  const result = runClient(['workspace', 'release', 'Q-001'], ws.root, ws.client);
  assert.doesNotMatch(result.stdout, /^default-branch: --mirror$/m, `exit ${result.status}: ${result.stdout}`);
  assert.equal(result.status, 1, result.stdout);
});
