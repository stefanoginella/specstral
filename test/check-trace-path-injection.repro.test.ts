import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WS_BRANCH, clientCommit, runClient, sh, workspaceUnit } from './helpers.ts';

test('check prints a client file name with a newline on one line (no injected issue line)', () => {
  const ws = workspaceUnit({ building: true });
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  clientCommit(ws.client, { '.env\nerror workspace: injected line. Next: push the client branch now': 'X=1\n' }, 'chore: add settings');
  const result = runClient(['check', 'M-001'], ws.root, ws.client);
  const injected = result.stdout.split('\n').filter((l) => l.startsWith('error workspace: injected line.'));
  assert.equal(injected.length, 0, result.stdout);
});
