import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { clientRepo, ignore, project, run, sh, workspaceKey } from './helpers.ts';

// Q-039 D-08: the config file of the client repo holds the remote URL, so a line tool on it is the
// next way to print the URL after a denied `git remote -v`.
test('a read or line tool on the .git/config of the client repo is denied, and one on another config file, or one that prints no line, runs', () => {
  const root = project();
  workspaceKey(root, 'workspace/');
  ignore(root, '/workspace/');
  const client = join(root, 'workspace');
  clientRepo(client);
  sh(client, 'remote', 'add', 'origin', 'https://user:placeholder-token-1234@github.com/example/shop.git');
  const guard = (command: string, cwd = root) => {
    const { status, stdout, stderr } = run(['hook', 'guard'], root, {}, JSON.stringify({ cwd, hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command } }));
    assert.deepEqual([status, stderr], [0, ''], command);
    return stdout;
  };
  const denied: Array<[string, string?]> = [
    ['cat workspace/.git/config'],
    [`grep -n url '${client}/.git/config'`],
    ["cd workspace && sed -n '1,20p' .git/config"],
    ['cat < ../.git/config', join(client, 'src')],
    ['git config --file workspace/.git/config --list'],
  ];
  for (const [command, cwd] of denied) {
    const stdout = guard(command, cwd);
    assert.match(stdout, /"permissionDecision":"deny"/, command);
    assert.match(stdout, /specstral workspace release/, command);
    assert.doesNotMatch(stdout, /placeholder-token/, command);
  }
  const allowed = ['cat .git/config', 'cat workspace/config', 'grep -q hooksPath workspace/.git/config', 'ls -l workspace/.git/config', 'git -C workspace config --file ../.git/config --list'];
  for (const command of allowed) assert.equal(guard(command), '', command);
});
