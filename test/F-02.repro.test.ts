import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WS_QUICK, clientCommit, commitAll, runClient, sh, workspaceUnit, write, wsQuick, type WorkspaceUnit } from './helpers.ts';

// F-02 repro: M-021.AC-01 "a version file whose version no tag or changelog heading names counts as
// not used"; D-08 "in use only when its version equals the latest tag's or the newest changelog
// heading's".

// A done quick Q-001 with one Fixed entry: a patch bump.
function patchQuick(): WorkspaceUnit {
  const ws = workspaceUnit();
  write(ws.root, WS_QUICK, wsQuick(ws.root).replace('\nstatus: defined\n', '\nstatus: done\nchangelog:\n  - "Fixed: the cart label reads Cart."\n'));
  commitAll(ws.root, 'docs: record the typo fix');
  return ws;
}

function versionFile(ws: WorkspaceUnit): string {
  const result = runClient(['workspace', 'release', 'Q-001'], ws.root, ws.client);
  assert.equal(result.status, 0, result.stderr);
  const line = result.stdout.split('\n').find((l) => l.startsWith('version-file: '));
  return `${line}\n${result.stdout}`;
}

test('F-02 trigger 1: tag v1.4.2, no changelog, package.json 1.4.3 (no tag or heading names 1.4.3): version-file is none', () => {
  const ws = patchQuick();
  clientCommit(ws.client, { 'package.json': '{\n  "name": "shop",\n  "version": "1.4.2"\n}\n' }, 'chore: release 1.4.2');
  sh(ws.client, 'tag', '-a', 'v1.4.2', '-m', 'v1.4.2');
  clientCommit(ws.client, { 'package.json': '{\n  "name": "shop",\n  "version": "1.4.3"\n}\n' }, 'chore: bump to 1.4.3');
  const out = versionFile(ws);
  assert.ok(out.startsWith('version-file: none\n'), out);
});

test('F-02 trigger 2: tag v1.4.2, newest changelog heading ## [1.5.0], package.json 1.5.0: version-file is package.json 1.5.0', () => {
  const ws = patchQuick();
  clientCommit(ws.client, { 'package.json': '{\n  "name": "shop",\n  "version": "1.4.2"\n}\n' }, 'chore: release 1.4.2');
  sh(ws.client, 'tag', '-a', 'v1.4.2', '-m', 'v1.4.2');
  clientCommit(ws.client, { 'package.json': '{\n  "name": "shop",\n  "version": "1.5.0"\n}\n', 'CHANGELOG.md': '# Changelog\n\n## [1.5.0] - 2026-11-01\n\n### Added\n\n- The cart.\n\n## [1.4.2] - 2026-10-02\n\n### Fixed\n\n- The total.\n' }, 'chore: release 1.5.0');
  const out = versionFile(ws);
  assert.ok(out.startsWith('version-file: package.json 1.5.0\n'), out);
});
