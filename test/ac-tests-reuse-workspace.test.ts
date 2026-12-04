import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WS_BRANCH, WS_REPORT, WS_SPEC, clientCommit, commitAll, read, runClient, sh, workspaceUnit, write, wsReport, type RunResult, type WorkspaceUnit } from './helpers.ts';

// Q-092 D-08 in workspace mode: --ac-tests --commit refuses a client commit that ac_test_commits
// already holds, so the client AC-test commit of an earlier approval is no AC-test commit of a new one.

const AC = '- AC-01: The cart shows the total, when an item is added.';

function set(ws: WorkspaceUnit, ...args: string[]): RunResult {
  return runClient(['set', 'M-001', ...args], ws.root, ws.client);
}

function ok(ws: WorkspaceUnit, ...args: string[]): void {
  const result = set(ws, ...args);
  assert.equal(result.status, 0, `${args.join(' ')}: ${result.stderr}`);
}

test('Q-092.AC-02: in workspace mode --ac-tests --commit refuses a client AC-test commit recorded under an earlier approval, after a re-approval, and records nothing', () => {
  const ws = workspaceUnit({ building: true });
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  const first = clientCommit(ws.client, { 'test/cart.test.js': "test('cart shows the total', () => {});\n" }, 'test: add the cart tests');
  write(ws.root, WS_REPORT, wsReport([`${first}: test: add the cart tests`]));
  ok(ws, 'building', '--ac-tests');
  const old = /\nac_test_commits:\n {2}- ([0-9a-f]{40}) ([0-9a-f]{12})\n/.exec(read(ws.root, WS_SPEC));
  assert.equal(old?.[1], first, 'the first client AC-test commit is recorded');
  commitAll(ws.root, 'docs: record the AC-test commit');
  const code = clientCommit(ws.client, { 'src/cart.js': 'export const total = 0;\n' }, 'feat: show the cart total');

  write(ws.root, WS_SPEC, read(ws.root, WS_SPEC).replace(AC, '- AC-01: The cart shows the total and the tax, when an item is added.'));
  write(ws.root, WS_REPORT, wsReport([`${first}: test: add the cart tests`, `${code}: feat: show the cart total`]));
  ok(ws, 'defined', '--approve');
  ok(ws, 'building');
  commitAll(ws.root, 'docs: approve the amendment');
  const hash12 = /\nspec_hash: ([0-9a-f]{12})/.exec(read(ws.root, WS_SPEC))?.[1] ?? '';
  assert.notEqual(hash12, old?.[2], 'the re-approval changed the spec hash');

  const before = read(ws.root, WS_SPEC);
  const reuse = set(ws, 'building', '--ac-tests', '--commit', first);
  assert.equal(reuse.status, 1, `expected a refusal: ${reuse.stdout}`);
  assert.match(reuse.stderr, /^ac-tests: [\s\S]* Next: /);
  assert.ok(reuse.stderr.includes(first.slice(0, 12)), reuse.stderr);
  assert.equal(read(ws.root, WS_SPEC), before);
  assert.doesNotMatch(read(ws.root, WS_SPEC), new RegExp(`${first} ${hash12}`));

  // A new client AC-test commit, named the same way, is recorded under the new approval.
  const next = clientCommit(ws.client, { 'test/tax.test.js': "test('cart shows the tax', () => {});\n" }, 'test: add the tax tests');
  const tax = clientCommit(ws.client, { 'src/tax.js': 'export const tax = 0;\n' }, 'feat: show the tax');
  write(ws.root, WS_REPORT, wsReport([`${first}: test: add the cart tests`, `${code}: feat: show the cart total`, `${next}: test: add the tax tests`, `${tax}: feat: show the tax`]));
  ok(ws, 'building', '--ac-tests', '--commit', next);
  assert.match(read(ws.root, WS_SPEC), new RegExp(`\\nac_test_commits:\\n {2}- ${first} ${old?.[2]}\\n {2}- ${next} ${hash12}\\n`));
});
