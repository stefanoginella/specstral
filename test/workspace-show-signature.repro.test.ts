import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { WS_BRANCH, WS_REPORT, commitAll, runClient, sh, tempDir, workspaceUnit, write, wsReport, type WorkspaceUnit } from './helpers.ts';

// Finding: the tamper check (src/ac-tests.ts:235) runs `git log -1 --format=%H -- <file>` in the
// client repo without `-c log.showSignature=false`. With a local log.showSignature=true and a local
// gpg.program set after the AC-test record, `check M-001`, plain `check`, and `set M-001 done` run
// that program on the host (.specstral/architecture/workspace.md ## Layout: no signature program).

const CART_TESTS = "import { test } from 'node:test';\n\ntest('cart shows the total', () => {});\ntest('cart shows zero when empty', () => {});\n";
const MAP = ['M-001.AC-01: workspace/test/cart.test.js: cart shows the total', 'M-001.AC-02: workspace/test/cart.test.js: cart shows zero when empty'];

interface Signed extends WorkspaceUnit {
  marker: string;
  script: string;
}

// M-001 building with a signed client AC-test commit on feat/shop (a user with commit.gpgSign gets
// one in normal use), recorded with --ac-tests; then the client's local config gets
// log.showSignature=true and gpg.program = a script that writes a marker.
function signed(): Signed {
  const ws = workspaceUnit({ building: true });
  const dir = tempDir('specstral-sig-');
  write(dir, 'sign.sh', "#!/bin/sh\ncat >/dev/null\nprintf '\\n[GNUPG:] SIG_CREATED D 1 8 00 1700000000 TEST\\n' >&2\nprintf -- '-----BEGIN PGP SIGNATURE-----\\n\\nZmFrZQ==\\n-----END PGP SIGNATURE-----\\n'\n");
  chmodSync(join(dir, 'sign.sh'), 0o755);
  const marker = join(dir, 'ran');
  write(dir, 'trap.sh', `#!/bin/sh\ntouch '${marker}'\nexit 1\n`);
  chmodSync(join(dir, 'trap.sh'), 0o755);
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  write(ws.client, 'test/cart.test.js', CART_TESTS);
  sh(ws.client, 'add', '-A');
  sh(ws.client, '-c', 'gpg.format=openpgp', '-c', `gpg.program=${join(dir, 'sign.sh')}`, '-c', 'user.signingKey=TEST', 'commit', '-q', '-S', '-m', 'test: add the cart tests');
  const commit = sh(ws.client, 'rev-parse', 'HEAD').trim();
  assert.match(sh(ws.client, 'cat-file', 'commit', commit), /^gpgsig -----BEGIN PGP SIGNATURE-----/m, 'the AC-test commit is signed');
  write(ws.root, WS_REPORT, `${wsReport([`${commit}: test: add the cart tests`], [`${commit}: npm test → 2 failing: src/cart.js does not exist yet`, ...MAP])}\n## Checklist\n\n- [x] AC-01\n- [x] AC-02\n`);
  const set = runClient(['set', 'M-001', 'building', '--ac-tests'], ws.root, ws.client);
  assert.equal(set.status, 0, set.stderr);
  commitAll(ws.root, 'docs: record the AC-test commit');
  sh(ws.client, 'config', 'log.showSignature', 'true');
  sh(ws.client, 'config', 'gpg.program', join(dir, 'trap.sh'));
  assert.equal(existsSync(marker), false, 'the trap ran before the run under test');
  return { ...ws, marker, script: join(dir, 'trap.sh') };
}

test('repro: check M-001 runs no client signature program in the tamper check', () => {
  const t = signed();
  const result = runClient(['check', 'M-001'], t.root, t.client);
  assert.equal(existsSync(t.marker), false, `the client gpg.program ran during check M-001:\n${result.stdout}`);
});

test('repro: plain check runs no client signature program in the tamper check', () => {
  const t = signed();
  const result = runClient(['check'], t.root, t.client);
  assert.equal(existsSync(t.marker), false, `the client gpg.program ran during check:\n${result.stdout}`);
});

test('repro: set M-001 done runs no client signature program in the tamper check', () => {
  const t = signed();
  const result = runClient(['set', 'M-001', 'done'], t.root, t.client);
  assert.equal(existsSync(t.marker), false, `the client gpg.program ran during set done (exit ${result.status}):\n${result.stdout}${result.stderr}`);
});
