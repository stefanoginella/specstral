import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { ROOT, tempDir } from './helpers.ts';

// Q-020 F-04: a hook command with a wrong name, in a working directory that cannot be read, is
// still refused (exit 1, not 2, so it blocks nothing), with no stack trace.

test('a wrong hook name is refused when the working directory cannot be read', () => {
  const dir = join(tempDir(), 'gone');
  const script = 'mkdir "$1" && cd "$1" && rmdir "$1" && exec "$2" "$3" hook stp';
  const result = spawnSync('/bin/sh', ['-c', script, 'sh', dir, process.execPath, join(ROOT, 'src/cli.ts')], { encoding: 'utf8', input: '{}' });
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /^hook: hook takes one name/m);
  assert.doesNotMatch(result.stderr, /^\s+at /m);
});
