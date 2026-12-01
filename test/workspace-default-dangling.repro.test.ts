import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runClient, sh, workspaceUnit } from './helpers.ts';

// M-023 F-22: a refs/remotes/origin/HEAD target that names no commit is set, so the workspace-default
// refusal names that target and does not say that origin/HEAD is not set.
test('M-023 F-22: with a dangling refs/remotes/origin/HEAD target and another branch, set building and check name the target in the workspace-default refusal, not an unset origin/HEAD', () => {
  const ws = workspaceUnit();
  sh(ws.client, 'branch', 'dev');
  sh(ws.client, 'symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/gone');
  const set = runClient(['set', 'M-001', 'building'], ws.root, ws.client);
  assert.equal(set.status, 1, set.stdout + set.stderr);
  assert.match(set.stderr, /^workspace-default: [^\n]*refs\/remotes\/origin\/HEAD names refs\/remotes\/origin\/gone, which is no commit/);
  const check = runClient(['check', 'M-001'], ws.root, ws.client);
  const errors = check.stdout.split('\n').filter((l) => / workspace-default: /.test(l));
  assert.equal(errors.length, 1, check.stdout);
  assert.match(errors[0]!, /refs\/remotes\/origin\/HEAD names refs\/remotes\/origin\/gone, which is no commit/);
  assert.doesNotMatch(set.stderr + errors[0], /is not set/);
});
