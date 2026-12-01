import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { WS_SPEC, read, runClient, sh, workspaceUnit, type WorkspaceUnit } from './helpers.ts';

// F01 repro (M-023.AC-03): a refs/remotes/origin/HEAD target with shell syntax that does not resolve
// to a commit (dangling, or a blob) must still be refused by set building and reported by check.

const setBuilding = (ws: WorkspaceUnit) => runClient(['set', 'M-001', 'building'], ws.root, ws.client);
const check = (ws: WorkspaceUnit) => runClient(['check', 'M-001'], ws.root, ws.client);
const target = 'refs/remotes/origin/$(touch${IFS}pwned)';

function assertRefused(ws: WorkspaceUnit): void {
  // The safe read of D-01 (symbolic-ref with one ref) prints the raw target to the session.
  const shown = sh(ws.client, '-c', 'core.fsmonitor=false', '--no-optional-locks', 'symbolic-ref', 'refs/remotes/origin/HEAD').trim();
  assert.equal(shown, target);
  const set = setBuilding(ws);
  assert.equal(set.status, 1, `set building did not refuse the origin/HEAD target ${target}:\nstatus ${set.status}\nstdout: ${set.stdout}\nstderr: ${set.stderr}`);
  assert.match(set.stderr, /^workspace-config: /);
  assert.ok(set.stderr.includes(target), set.stderr);
  assert.match(read(ws.root, WS_SPEC), /\nstatus: defined\n/);
  const result = check(ws);
  const errors = result.stdout.split('\n').filter((l) => /^error \S+ workspace-config: /.test(l));
  assert.ok(errors.some((l) => l.includes(target)), `check does not report the origin/HEAD target:\n${result.stdout}`);
  for (const dir of [ws.root, ws.client]) assert.equal(existsSync(join(dir, 'pwned')), false);
}

test('F01 repro: a dangling refs/remotes/origin/HEAD target with shell syntax is refused', () => {
  const ws = workspaceUnit();
  sh(ws.client, 'symbolic-ref', 'refs/remotes/origin/HEAD', target);
  assertRefused(ws);
});

test('F01 repro: a refs/remotes/origin/HEAD target with shell syntax that names a blob is refused', () => {
  const ws = workspaceUnit();
  const blob = sh(ws.client, 'rev-parse', 'HEAD:src/app.ts').trim();
  sh(ws.client, 'update-ref', target, blob);
  sh(ws.client, 'symbolic-ref', 'refs/remotes/origin/HEAD', target);
  assertRefused(ws);
});

test('F01 repro: check reports a dangling refs/remotes/origin/HEAD target with shell syntax', () => {
  const ws = workspaceUnit();
  sh(ws.client, 'symbolic-ref', 'refs/remotes/origin/HEAD', target);
  const result = check(ws);
  const errors = result.stdout.split('\n').filter((l) => /^error \S+ workspace-config: /.test(l));
  assert.ok(errors.some((l) => l.includes(target)), `check does not report the origin/HEAD target (status ${result.status}):\n${result.stdout}`);
});
