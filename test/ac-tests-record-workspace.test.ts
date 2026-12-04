import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WS_BRANCH, WS_REPORT, WS_SPEC, clientCommit, read, runClient, sh, workspaceUnit, write, wsReport, type RunResult, type WorkspaceUnit } from './helpers.ts';

// Q-092 D-01, D-02 in workspace mode: --ac-tests records only a client commit that is one plain
// commit of client test files only, the client HEAD or the commit that --commit names on the unit's
// client branch.

const TEST_FILE = 'test/cart.test.js';
const AC_TEST = "test('cart shows the total', () => {});\n";

function set(ws: WorkspaceUnit, ...args: string[]): RunResult {
  return runClient(['set', 'M-001', 'building', '--ac-tests', ...args], ws.root, ws.client);
}

// Lists the client commits in ## Client commits of the unit record, so the start check passes.
function listed(ws: WorkspaceUnit, commits: string[]): void {
  write(ws.root, WS_REPORT, wsReport(commits.map((c) => `${c}: test: a client commit`)));
}

// A client merge commit on the checked-out client branch that brings one client test-only commit
// from a side branch; returns the side commit and the merge.
function clientMerge(ws: WorkspaceUnit): { side: string; merge: string } {
  sh(ws.client, 'switch', '-q', '-c', 'side');
  const side = clientCommit(ws.client, { 'test/page.test.js': "test('page', () => {});\n" }, 'test: add the page tests');
  sh(ws.client, 'switch', '-q', WS_BRANCH);
  sh(ws.client, 'merge', '-q', '--no-ff', '-m', 'test: merge the page tests', 'side');
  // A branch other than main, feat/*, fix/*, and release/* makes the client default branch unknown.
  sh(ws.client, 'branch', '-q', '-D', 'side');
  const merge = sh(ws.client, 'rev-parse', 'HEAD').trim();
  assert.equal(sh(ws.client, 'rev-list', '--parents', '-n', '1', merge).trim().split(' ').length, 3, 'the client HEAD is a merge');
  return { side, merge };
}

// The call is refused with rule ac-tests and names --commit <sha>, and the unit spec is byte for
// byte as before.
function refused(ws: WorkspaceUnit, args: string[]): string {
  const before = read(ws.root, WS_SPEC);
  const result = set(ws, ...args);
  assert.equal(result.status, 1, `expected a refusal: ${result.stdout}`);
  assert.match(result.stderr, /^ac-tests: [\s\S]* Next: /);
  assert.ok(result.stderr.includes('--commit <sha>'), result.stderr);
  assert.equal(read(ws.root, WS_SPEC), before);
  assert.doesNotMatch(read(ws.root, WS_SPEC), /ac_test_commits/);
  return result.stderr;
}

test('Q-092.AC-01: in workspace mode --ac-tests refuses a client HEAD that touches a client test file and client code, records nothing, and names --commit <sha>', () => {
  const ws = workspaceUnit({ building: true });
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  const mixed = clientCommit(ws.client, { [TEST_FILE]: AC_TEST, 'src/cart.js': 'export const total = 0;\n' }, 'test: add the cart tests');
  listed(ws, [mixed]);
  assert.match(refused(ws, []), /the client HEAD [0-9a-f]{12} touches files outside the test paths: workspace\/src\/cart\.js/);
});

test('Q-092.AC-01: in workspace mode --ac-tests refuses a client merge HEAD that brings only client test files, records nothing, and names --commit <sha>', () => {
  const ws = workspaceUnit({ building: true });
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  const { side, merge } = clientMerge(ws);
  listed(ws, [side, merge]);
  assert.match(refused(ws, []), /the client HEAD [0-9a-f]{12} is a merge/);
});

test('Q-092.AC-02: in workspace mode --ac-tests --commit refuses and records nothing when the named client commit on the client branch touches no client test file, touches client code, or is a merge', () => {
  const ws = workspaceUnit({ building: true });
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  const tests = clientCommit(ws.client, { [TEST_FILE]: AC_TEST }, 'test: add the cart tests');
  const mixed = clientCommit(ws.client, { 'test/year.test.js': "test('year', () => {});\n", 'src/cart.js': 'export const total = 0;\n' }, 'test: add the year tests');
  const { side, merge } = clientMerge(ws);
  const docs = clientCommit(ws.client, { 'README.md': '# Cart\n' }, 'docs: describe the cart');
  listed(ws, [tests, mixed, side, merge, docs]);
  for (const named of [docs, mixed, merge]) refused(ws, ['--commit', named]);
  const recorded = set(ws, '--commit', tests);
  assert.equal(recorded.status, 0, recorded.stderr);
  assert.match(read(ws.root, WS_SPEC), new RegExp(`\\nac_test_commits:\\n  - ${tests} [0-9a-f]{12}\\n`));
});
