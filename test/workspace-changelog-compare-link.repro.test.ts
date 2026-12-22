import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WS_QUICK, WS_QUICK_BRANCH, clientCommit, commitAll, runClient, sh, workspaceUnit, write, wsQuick } from './helpers.ts';

// F-11: a release-please heading with a compare link keeps the previous version literally.
test('F-11: the changelog heading form of a compare-link heading names no stale previous version', () => {
  const ws = workspaceUnit();
  write(ws.root, WS_QUICK, wsQuick(ws.root).replace('\nstatus: defined\n', '\nstatus: done\nchangelog:\n  - "Fixed: the cart label reads Cart."\n'));
  commitAll(ws.root, 'docs: record the typo fix');
  const log = '# Changelog\n\n## [1.4.2](https://github.com/o/r/compare/v1.4.1...v1.4.2) (2026-10-02)\n\n### Bug Fixes\n\n- The total.\n';
  clientCommit(ws.client, { 'package.json': '{\n  "name": "shop",\n  "version": "1.4.2"\n}\n', 'CHANGELOG.md': log }, 'chore: release 1.4.2');
  sh(ws.client, 'tag', '-a', 'v1.4.2', '-m', 'v1.4.2');
  sh(ws.client, 'switch', '-q', '-c', WS_QUICK_BRANCH);
  clientCommit(ws.client, { 'src/cart.ts': 'export const label = "Cart";\n' }, 'fix: name the cart');
  const result = runClient(['workspace', 'release', 'Q-001'], ws.root, ws.client);
  assert.equal(result.status, 0, result.stderr);
  const line = result.stdout.split('\n').find((l) => l.startsWith('changelog:')) ?? '';
  const filled = line.replaceAll('<version>', '1.4.3').replace('<date>', '2026-11-30');
  assert.doesNotMatch(filled, /v1\.4\.1\.\.\.v1\.4\.3/, 'the filled form links the range v1.4.1...v1.4.3');
});
