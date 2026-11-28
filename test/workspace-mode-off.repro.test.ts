import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WS_BRANCH, WS_REPORT, clientCommit, commitAll, read, run, runClient, sh, workspaceUnit, write } from './helpers.ts';

// Finding F-06 (M-019 report D-28): once workspace mode is turned off (setup's Off removes the
// workspace: key), a done unit that workspace mode built must not fail `specstral check`: check
// skips the client tamper check and traceability of a unit whose recorded AC-test commits are
// client commits, accepts its map lines and ## Client commits lines, and warns once per unit.

const CART_TESTS = "import { test } from 'node:test';\n\ntest('cart shows the total', () => {});\ntest('cart shows zero when empty', () => {});\n";
const MAP = ['M-001.AC-01: workspace/test/cart.test.js: cart shows the total', 'M-001.AC-02: workspace/test/cart.test.js: cart shows zero when empty'];

const errors = (stdout: string) => stdout.split('\n').filter((l) => /^error /.test(l));
// The warning of a skipped unit: it names the unit, its client AC-test commit, and the skip.
const skips = (stdout: string, commit: string) => stdout.split('\n').filter((l) => /^warn /.test(l) && l.includes('M-001') && l.includes(commit.slice(0, 12)) && /skip/i.test(l));

test('a done unit built in workspace mode passes check after workspace mode is turned off, with one warning', () => {
  const ws = workspaceUnit({ building: true });
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  const commit = clientCommit(ws.client, { 'test/cart.test.js': CART_TESTS }, 'test: add the cart tests');
  const report = (checked: boolean) =>
    `---\nid: M-001\n---\n\n## Checklist\n\n- [${checked ? 'x' : ' '}] AC-01 and AC-02\n\n## Client commits\n\n- ${commit}: test: add the cart tests\n\n## AC tests\n\n- ${commit}: npm test → 2 failing: src/cart.js does not exist yet\n${MAP.map((l) => `- ${l}\n`).join('')}`;
  write(ws.root, WS_REPORT, report(false));
  const set = runClient(['set', 'M-001', 'building', '--ac-tests'], ws.root, ws.client);
  assert.equal(set.status, 0, set.stderr);
  write(ws.root, WS_REPORT, report(true));
  commitAll(ws.root, 'docs: record the AC-test commit');
  const done = runClient(['set', 'M-001', 'done'], ws.root, ws.client);
  assert.equal(done.status, 0, `set done: ${done.stderr}`);
  commitAll(ws.root, 'docs: close the cart');

  // Workspace mode on: the done unit passes, with no skip.
  const on = runClient(['check', 'M-001'], ws.root, ws.client);
  assert.deepEqual(errors(on.stdout), [], `mode on:\n${on.stdout}`);
  assert.deepEqual(skips(on.stdout, commit), [], `mode on:\n${on.stdout}`);
  assert.equal(on.status, 0, on.stdout);

  // Setup's Off: the workspace: key is removed; the .gitignore entry and the client folder stay.
  const config = read(ws.root, '.specstral/config.yaml');
  assert.match(config, /^workspace: workspace\/$/m);
  write(ws.root, '.specstral/config.yaml', config.replace(/^workspace: workspace\/\n/m, ''));
  commitAll(ws.root, 'chore: turn workspace mode off');

  const off = run(['check', 'M-001'], ws.root);
  const all = run(['check'], ws.root);
  assert.deepEqual(errors(off.stdout), [], `mode off, check M-001:\n${off.stdout}`);
  assert.equal(skips(off.stdout, commit).length, 1, `mode off, check M-001:\n${off.stdout}`);
  assert.equal(off.status, 0, off.stdout);
  assert.deepEqual(errors(all.stdout), [], `mode off, check:\n${all.stdout}`);
  assert.equal(skips(all.stdout, commit).length, 1, `mode off, check:\n${all.stdout}`);
});
