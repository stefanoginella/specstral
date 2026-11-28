import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WS_BRANCH, WS_SPEC, clientCommit, read, runClient, sh, workspaceUnit, type RunResult, type WorkspaceUnit } from './helpers.ts';

// M-019 report D-29 (F-39): when refs/remotes/origin/HEAD is unset and the client repo has a branch
// other than main, master, feat/*, and fix/*, the client default branch is unknown: set building
// refuses and check reports rule workspace-default, with the command that points
// refs/remotes/origin/HEAD at the default branch, and the client's own history gives no
// workspace-trace error.

const traces = (out: string) => out.split('\n').filter((l) => /^error \S+ workspace-trace: /.test(l));
const defaults = (out: string) => out.split('\n').filter((l) => /^error \S+ workspace-default: /.test(l));
const FIX = /git -C 'workspace' symbolic-ref refs\/remotes\/origin\/HEAD /;

function unknownDefault(ws: WorkspaceUnit, check: RunResult): void {
  const errors = defaults(check.stdout);
  assert.equal(errors.length, 1, check.stdout);
  assert.match(errors[0]!, FIX);
  assert.match(errors[0]!, /\bdevelop\b/);
  assert.deepEqual(traces(check.stdout), [], check.stdout);
  assert.equal(check.status, 1, check.stdout);
  const set = runClient(['set', 'M-001', 'building'], ws.root, ws.client);
  assert.equal(set.status, 1, `expected a refusal: ${set.stdout}`);
  assert.match(set.stderr, /^workspace-default: /);
  assert.match(set.stderr, FIX);
  assert.match(read(ws.root, WS_SPEC), /\nstatus: building\n/);
}

test('repro: a develop-only client repo without origin/HEAD gives workspace-default, and its own history stays out of workspace-trace', () => {
  const ws = workspaceUnit({ building: true });
  sh(ws.client, 'branch', '-m', 'main', 'develop');
  clientCommit(ws.client, { 'src/a.js': 'export {};\n' }, 'fix: apply D-12 of the team log');
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  clientCommit(ws.client, { 'src/cart.js': 'export {};\n' }, 'feat: add the cart');
  unknownDefault(ws, runClient(['check', 'M-001'], ws.root, ws.client));
});

test('repro: main present, develop the real default, no origin/HEAD: workspace-default, and develop-only commits stay out of workspace-trace', () => {
  const ws = workspaceUnit({ building: true });
  sh(ws.client, 'switch', '-q', '-c', 'develop');
  clientCommit(ws.client, { 'src/a.js': 'export {};\n' }, 'fix: apply D-12 of the team log');
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  clientCommit(ws.client, { 'src/cart.js': 'export {};\n' }, 'feat: add the cart');
  unknownDefault(ws, runClient(['check', 'M-001'], ws.root, ws.client));
});
