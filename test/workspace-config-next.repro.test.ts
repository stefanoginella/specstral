import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runClient, sh, workspaceUnit } from './helpers.ts';

// workspace-flow.md ## Check: workspace-config errors carry "the line of ## Git in the client repo and
// its command as the next action"; the line format is `<key> (<file>): git -C '<path>' config --file <file> --unset-all <key>`.
test('repro: check <ID> workspace-config gives the --unset-all command as the next action, not followed by a period', () => {
  const ws = workspaceUnit();
  sh(ws.client, 'config', 'core.sshCommand', '/bin/false');
  const result = runClient(['check', 'M-001'], ws.root, ws.client);
  const line = result.stdout.split('\n').find((l) => l.includes('workspace-config')) ?? '';
  const next = line.split(' Next: ')[1] ?? '';
  assert.match(next, /--unset-all core\.sshcommand(\s|$)/, 'the command is not in the next action');
  assert.doesNotMatch(line, /--unset-all core\.sshcommand\./, 'a sentence period follows the command');
});
