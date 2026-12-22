import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { clientRepo, ignore, project, run, workspaceKey } from './helpers.ts';

// The risk "a program of the client repo's git config runs on the host" (.specstral/testing.md
// ## Risks): the read form with an option that runs such a program is no safe form.
test('Q-039.AC-04: an option that runs a program of the client git config is in no form: grep --textconv or -O, and --show-signature, --textconv, or a %G format of log or show', () => {
  const root = project();
  workspaceKey(root, 'workspace/');
  ignore(root, '/workspace/');
  clientRepo(join(root, 'workspace'));
  const guard = (command: string) => {
    const { status, stdout, stderr } = run(['hook', 'guard-client'], root, {}, JSON.stringify({ cwd: root, hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command } }));
    assert.deepEqual([status, stderr], [0, ''], command);
    return stdout;
  };
  const grep = "git -C 'workspace' -c core.fsmonitor=false --no-optional-locks grep";
  const log = (sub: string) => `git -C 'workspace' -c core.fsmonitor=false -c log.showSignature=false --no-optional-locks ${sub} --no-textconv --no-ext-diff`;
  const denied = [
    `${grep} --textconv total`,
    `${grep} --no-textconv --textconv total`,
    `${grep} --textc total`,
    `${grep} -O total`,
    `${grep} -nO total`,
    `${grep} -Oless total`,
    `${grep} --open-files-in-pager total`,
    `${grep} --open-files-in-pager=less total`,
    `${grep} --open total`,
    `${log('log')} --format=%G?`,
    `${log('log')} --format='%H %GK' -1`,
    `${log('log')} --pretty=format:%h%+GS`,
    `${log('show')} --pretty='tformat:%%%GF' HEAD`,
    `${log('log')} --show-signature`,
    `${log('log')} --textconv -1`,
    `${log('show')} --no-show-signature --show-signature`,
    `${log('show')} --textconv HEAD`,
  ];
  assert.deepEqual(denied.filter((command) => !/"permissionDecision":"deny"/.test(guard(command))), [], 'these calls run');
  for (const command of denied) assert.match(guard(command), /grep --textconv or -O/, command);
  const allowed = [`${grep} --textconv --no-textconv total`, `${grep} --text -o total`, `${grep} --or -e a -e b`, `${grep} -e -O`, `${log('log')} --format='%h %%G %an'`, `${log('log')} --grep=%G?`, ...['log', 'show'].flatMap((sub) => [`${log(sub)} --show-signature --no-show-signature`, `${log(sub)} --textconv --no-textconv`])];
  assert.deepEqual(allowed.filter((command) => guard(command) !== ''), [], 'these calls are denied');
});
