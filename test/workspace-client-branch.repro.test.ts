import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WS_BRANCH, WS_REPORT, clientCommit, commitAll, runClient, sh, workspaceUnit, write, wsReport } from './helpers.ts';

const CART_TESTS = "import { test } from 'node:test';\n\ntest('cart shows the total', () => {});\ntest('cart shows zero when empty', () => {});\n";
const MAP = ['M-001.AC-01: workspace/test/cart.test.js: cart shows the total', 'M-001.AC-02: workspace/test/cart.test.js: cart shows zero when empty'];

test('check reports no traceability or tamper error when each AC maps to a client file that holds its test name on the unit branch, while the clean client repo is on a quick branch', () => {
  const ws = workspaceUnit({ building: true });
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  const commit = clientCommit(ws.client, { 'test/cart.test.js': CART_TESTS }, 'test: add the cart tests');
  write(ws.root, WS_REPORT, wsReport([`${commit}: test: add the cart tests`], [`${commit}: npm test → 2 failing: src/cart.js does not exist yet`, ...MAP]));
  const set = runClient(['set', 'M-001', 'building', '--ac-tests'], ws.root, ws.client);
  assert.equal(set.status, 0, set.stderr);
  commitAll(ws.root, 'docs: record the AC-test commit');
  const before = runClient(['check', 'M-001'], ws.root, ws.client);
  const bad = (out: string) => out.split('\n').filter((l) => /^error \S+ (traceability|tamper): /.test(l));
  assert.deepEqual(bad(before.stdout), [], `on the unit branch: ${before.stdout}`);
  // A quick's session switches the clean client repo to fix/<slug>, made from the default branch.
  sh(ws.client, 'switch', '-q', 'main');
  sh(ws.client, 'switch', '-q', '-c', 'fix/typo');
  const after = runClient(['check', 'M-001'], ws.root, ws.client);
  assert.deepEqual(bad(after.stdout), [], `on fix/typo: ${after.stdout}`);
});
