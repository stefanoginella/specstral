import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WS_BRANCH, WS_REPORT, WS_SPEC, clientCommit, read, runClient, sh, workspaceUnit, write, wsReport } from './helpers.ts';

// Q-021 F-16: a workspace start refusal of set <ID> building --ac-tests --commit <sha> keeps
// --commit <sha> in its Next text, so the command that it tells the user to run again is the same.

test('Q-021: a workspace start refusal of set building --ac-tests --commit names --ac-tests --commit <sha> in its Next text and records nothing', () => {
  const ws = workspaceUnit({ building: true });
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  const commit = clientCommit(ws.client, { 'test/cart.test.js': "test('cart shows the total', () => {});\n" }, 'test: add the cart tests');
  write(ws.root, WS_REPORT, wsReport([`${commit}: test: add the cart tests`]));
  write(ws.client, 'notes.md', '# Notes\n');
  const before = read(ws.root, WS_SPEC);

  const result = runClient(['set', 'M-001', 'building', '--ac-tests', '--commit', commit], ws.root, ws.client);
  assert.equal(result.status, 1, `expected a refusal: ${result.stdout}`);
  assert.match(result.stderr, /^workspace-changes: [\s\S]* Next: /);
  const next = result.stderr.slice(result.stderr.indexOf(' Next: '));
  assert.ok(next.includes('specstral set M-001 building --ac-tests --commit <sha> again.'), result.stderr);
  assert.equal(read(ws.root, WS_SPEC), before);
  assert.doesNotMatch(read(ws.root, WS_SPEC), /ac_test_commits/);
});
