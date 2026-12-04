import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, tempDir, write } from './helpers.ts';

// The caller's git environment (B-095): a push gate that rewrites push URLs through
// GIT_CONFIG_COUNT, GIT_CONFIG_KEY_<n>, and GIT_CONFIG_VALUE_<n>, a GIT_CONFIG_PARAMETERS entry,
// and another GIT_* variable. The suite's git helpers must give the results of a clean environment.
const CALLER_GIT_ENV: Record<string, string> = {
  GIT_CONFIG_COUNT: '1',
  GIT_CONFIG_KEY_0: 'url.push-needs-approval://github.com/.pushInsteadOf',
  GIT_CONFIG_VALUE_0: 'https://github.com/',
  GIT_CONFIG_PARAMETERS: "'test.injected'='yes'",
  GIT_AUTHOR_NAME: 'Intruder',
};

// A script that uses the suite's git helpers (project, sh, run) in a process of its own, as a
// test file does, and prints what they give.
function helpersScript(): string {
  const dir = tempDir('specstral-git-env-');
  const helpers = pathToFileURL(join(ROOT, 'test/helpers.ts')).href;
  write(
    dir,
    'probe.mts',
    `import { project, run, sh } from ${JSON.stringify(helpers)};
const root = project();
sh(root, 'remote', 'add', 'origin', 'https://github.com/example/tally.git');
let injected = '';
try { injected = sh(root, 'config', '--get', 'test.injected').trim(); } catch { injected = '(unset)'; }
const status = run(['status'], root);
console.log(JSON.stringify({
  push: sh(root, 'remote', 'get-url', '--push', 'origin').trim(),
  author: sh(root, 'log', '-1', '--format=%an').trim(),
  injected,
  status: status.status,
  statusOut: status.stdout,
}));
`,
  );
  return join(dir, 'probe.mts');
}

function probe(script: string, env: Record<string, string>): Record<string, unknown> {
  const result = spawnSync(process.execPath, [script], { encoding: 'utf8', env: { ...process.env, ...env } });
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout) as Record<string, unknown>;
}

test('Q-019.AC-01: the git helpers give the same results when the caller environment holds GIT_CONFIG_* and other GIT_* variables', () => {
  const script = helpersScript();
  const clean = probe(script, {});
  const polluted = probe(script, CALLER_GIT_ENV);
  assert.equal(polluted.push, 'https://github.com/example/tally.git');
  assert.equal(polluted.author, 'Test');
  assert.equal(polluted.injected, '(unset)');
  assert.deepEqual(polluted, clean);
});
