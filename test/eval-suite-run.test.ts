import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, tempDir, write } from './helpers.ts';

// The eval suite driver run as a process, in a sandbox copy of the repo: its scripts, a link to
// node_modules, and eval cases a, b, c, and d, so the driver writes no file of this repo (its
// reach map). A stub `claude` on PATH logs one `start ttl=<prompt cache TTL>` line per case,
// waits a second, then logs `end`; it writes no result.
interface Sandbox { dir: string; log: string; env: Record<string, string> }

function sandbox(): Sandbox {
  const dir = tempDir('specstral-driver-');
  mkdirSync(join(dir, 'scripts'));
  for (const f of ['eval-suite.ts', 'eval-reach.ts', 'build.ts']) copyFileSync(join(ROOT, 'scripts', f), join(dir, 'scripts', f));
  copyFileSync(join(ROOT, 'package.json'), join(dir, 'package.json'));
  symlinkSync(join(ROOT, 'node_modules'), join(dir, 'node_modules'));
  for (const c of ['a', 'b', 'c', 'd']) write(dir, `evals/${c}/case.yaml`, `name: ${c}\n`);
  const log = join(dir, 'claude.log');
  write(dir, 'stub/claude', `#!/bin/sh\necho "start ttl=\${CLAUDE_CODE_PROMPT_CACHE_TTL:-unset}" >> '${log}'\nsleep 1\necho end >> '${log}'\n`);
  chmodSync(join(dir, 'stub/claude'), 0o755);
  // A caller TTL of 1h: the driver sets its own.
  return { dir, log, env: { PATH: `${join(dir, 'stub')}:${process.env.PATH ?? ''}`, CLAUDE_CODE_PROMPT_CACHE_TTL: '1h' } };
}

function driver(box: Sandbox, args: string[]) {
  return spawnSync(process.execPath, [join(box.dir, 'scripts/eval-suite.ts'), '--out', join(box.dir, 'out'), ...args], {
    cwd: box.dir, encoding: 'utf8', env: { ...process.env, ...box.env }, timeout: 60_000,
  });
}

function logLines(box: Sandbox): string[] {
  return existsSync(box.log) ? readFileSync(box.log, 'utf8').trim().split('\n') : [];
}

test('Q-019.AC-02: each case starts claude with a 5-minute prompt cache TTL, and 3 cases run at once when --lanes is not given', () => {
  const box = sandbox();
  const result = driver(box, ['--cap', '100', '--runs', '1', 'a', 'b', 'c', 'd']);
  const lines = logLines(box);
  const beforeFirstEnd = lines.slice(0, lines.indexOf('end'));
  assert.deepEqual(beforeFirstEnd, ['start ttl=5m', 'start ttl=5m', 'start ttl=5m'], `${result.stdout}${result.stderr}`);
  for (const l of lines.filter((x) => x.startsWith('start'))) assert.equal(l, 'start ttl=5m');
});

test('Q-019.AC-03: --dry-run with case names and no --reach is a usage error that starts no case', () => {
  const box = sandbox();
  const result = driver(box, ['--cap', '100', '--runs', '1', '--dry-run', 'a']);
  assert.equal(result.status, 2, `${result.stdout}${result.stderr}`);
  assert.match(result.stderr, /--dry-run/);
  assert.deepEqual(logLines(box), []);
});

test('Q-019.AC-03: --dry-run with no case names and no --reach is a usage error that starts no case', () => {
  const box = sandbox();
  const result = driver(box, ['--cap', '100', '--runs', '1', '--dry-run']);
  assert.equal(result.status, 2, `${result.stdout}${result.stderr}`);
  assert.match(result.stderr, /--dry-run/);
  assert.deepEqual(logLines(box), []);
});
