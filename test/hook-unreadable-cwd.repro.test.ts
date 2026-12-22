import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { ROOT, tempDir } from './helpers.ts';

// Q-020.AC-02 (B-115): a hook runs in a working directory that cannot be read (a macOS privacy
// denial gives EPERM). A removed working directory makes the same process.cwd() call fail.

const CLI = join(ROOT, 'src/cli.ts');
const INPUTS: Record<string, string> = {
  stop: JSON.stringify({ session_id: 's1', stop_hook_active: false }),
  'pre-tool-use': JSON.stringify({ session_id: 's1', tool_name: 'Edit', tool_input: { file_path: 'test/a.test.ts' } }),
  guard: JSON.stringify({ session_id: 's1', tool_name: 'Bash', tool_input: { command: 'cat .env' } }),
  'guard-client': JSON.stringify({ session_id: 's1', tool_name: 'Bash', tool_input: { command: 'git -C workspace status' } }),
};

function hookInGoneDir(name: string) {
  const dir = join(tempDir(), 'gone');
  const script = 'mkdir "$1" && cd "$1" && rmdir "$1" && exec "$2" "$3" hook "$4"';
  return spawnSync('/bin/sh', ['-c', script, 'sh', dir, process.execPath, CLI, name], { encoding: 'utf8', input: INPUTS[name] });
}

for (const name of ['stop', 'pre-tool-use', 'guard', 'guard-client']) {
  test(`Q-020.AC-02: hook ${name} exits 0 with no stack trace and no output when the working directory cannot be read`, () => {
    const result = hookInGoneDir(name);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, '');
    assert.doesNotMatch(result.stderr, /^\s+at /m);
  });
}
