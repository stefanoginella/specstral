import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WS_QUICK, clientCommit, commitAll, runClient, workspaceUnit, write, wsQuick } from './helpers.ts';

// F-13: a pre-release newest changelog heading, no tags, a Fixed entry.
test('F-13: a pre-release changelog heading is not read as a released X.Y.Z with its suffix kept in the heading form', () => {
  const ws = workspaceUnit();
  write(ws.root, WS_QUICK, wsQuick(ws.root).replace('\nstatus: defined\n', '\nstatus: done\nchangelog:\n  - "Fixed: the cart label reads Cart."\n'));
  commitAll(ws.root, 'docs: record the typo fix');
  const changelog = '# Changelog\n\n## [2.0.0-rc.1] - 2026-10-02\n\n- The new cart.\n\n## [1.9.0] - 2026-09-01\n\n- The list.\n';
  clientCommit(ws.client, { 'CHANGELOG.md': changelog }, 'docs: add the changelog');
  const r = runClient(['workspace', 'release', 'Q-001'], ws.root, ws.client);
  assert.equal(r.status, 0, r.stderr);
  assert.doesNotMatch(r.stdout, /changelog: CHANGELOG\.md ## \[<version>-rc\.1\] - <date> flat/);
  assert.doesNotMatch(r.stdout, /version: 2\.0\.0 -> 2\.0\.1/);
});
