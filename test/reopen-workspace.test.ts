import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WS_BRANCH, WS_REPORT, WS_SPEC, clientCommit, commitAll, read, runClient, sh, workspaceUnit, write, wsReport, type RunResult, type WorkspaceUnit } from './helpers.ts';

// The reopen of a `done` milestone in workspace mode (Q-043): the start refusals of
// .specstral/architecture/workspace-flow.md ## The start, and the tamper check on the client history.

const TESTS = "test('cart shows the total', () => {});\ntest('cart shows zero when empty', () => {});\n";
const MAP = ['M-001.AC-01: workspace/test/cart.test.js: cart shows the total', 'M-001.AC-02: workspace/test/cart.test.js: cart shows zero when empty'];

function set(ws: WorkspaceUnit, ...args: string[]): RunResult {
  return runClient(['set', 'M-001', ...args], ws.root, ws.client);
}

// The record of M-001 with its client commits, and a closed checklist.
function record(ws: WorkspaceUnit, commits: string[]): void {
  write(ws.root, WS_REPORT, `${wsReport(commits, MAP)}\n## Checklist\n\n- [x] AC-01\n- [x] AC-02\n`);
}

// M-001 done, with its AC-test commit on the client branch.
function done(): WorkspaceUnit & { commit: string } {
  const ws = workspaceUnit({ building: true });
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  const commit = clientCommit(ws.client, { 'test/cart.test.js': TESTS }, 'test: add the cart tests');
  record(ws, [`${commit}: test: add the cart tests`]);
  for (const args of [['building', '--ac-tests'], ['done']]) {
    const result = set(ws, ...args);
    assert.equal(result.status, 0, result.stderr);
  }
  commitAll(ws.root, 'docs: record the cart');
  return { ...ws, commit };
}

function refused(ws: WorkspaceUnit, reason: RegExp): void {
  const before = read(ws.root, WS_SPEC);
  const result = set(ws, 'building');
  assert.equal(result.status, 1, `expected a refusal: ${result.stdout}`);
  assert.match(result.stderr, reason);
  assert.match(result.stderr, / Next: \S/);
  assert.equal(read(ws.root, WS_SPEC), before);
}

test('Q-043.AC-01, Q-043.AC-02: in workspace mode, a done milestone is not reopened over uncommitted client changes, and is reopened on its client AC-test commit without them', () => {
  const ws = done();
  write(ws.client, 'src/app.ts', 'export {};\n');
  refused(ws, /^workspace-changes: [\s\S]*workspace\/src\/app\.ts/);
  sh(ws.client, 'commit', '-q', '-a', '-m', 'feat: empty the app');
  refused(ws, /^workspace-branch: /);
  const app = sh(ws.client, 'rev-parse', 'HEAD').trim();
  record(ws, [`${ws.commit}: test: add the cart tests`, `${app}: feat: empty the app`]);
  const before = read(ws.root, WS_SPEC);
  const result = set(ws, 'building');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout.trim(), 'M-001: done → building');
  assert.equal(read(ws.root, WS_SPEC), before.replace('\nstatus: done\n', '\nstatus: building\n'));
});

test('Q-043.AC-02: in workspace mode, a done milestone whose client AC test file an unrecorded client commit changed is not reopened', () => {
  const ws = done();
  const weaker = clientCommit(ws.client, { 'test/cart.test.js': `${TESTS}// weaker\n` }, 'fix: weaken the test');
  record(ws, [`${ws.commit}: test: add the cart tests`, `${weaker}: fix: weaken the test`]);
  refused(ws, /^tamper: .*workspace\/test\/cart\.test\.js/);
});
