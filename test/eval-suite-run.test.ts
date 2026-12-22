import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, sh, tempDir, write } from './helpers.ts';

// The eval suite driver run as a process, in a sandbox copy of the repo: its scripts, a link to
// node_modules, and eval cases a, b, c, and d, so the driver writes no file of this repo (its
// reach map). A stub `claude` on PATH logs one `start ttl=<prompt cache TTL>` line per case,
// waits a second, then logs `end`; it writes no result. In a second log, it writes one line per case with
// its `--model` argument and the models that its environment gives the agent names `opus` and `sonnet`.
interface Sandbox { dir: string; log: string; models: string; env: Record<string, string | undefined> }

function sandbox(): Sandbox {
  const dir = tempDir('specstral-driver-');
  mkdirSync(join(dir, 'scripts'));
  for (const f of ['eval-suite.ts', 'eval-reach.ts', 'build.ts']) copyFileSync(join(ROOT, 'scripts', f), join(dir, 'scripts', f));
  copyFileSync(join(ROOT, 'package.json'), join(dir, 'package.json'));
  symlinkSync(join(ROOT, 'node_modules'), join(dir, 'node_modules'));
  for (const c of ['a', 'b', 'c', 'd']) write(dir, `evals/${c}/case.yaml`, `name: ${c}\n`);
  const log = join(dir, 'claude.log');
  const models = join(dir, 'models.log');
  const logModels = `model=unset\nprev=\nfor arg in "$@"; do\n  [ "$prev" = --model ] && model=$arg\n  prev=$arg\ndone\necho "session=$model opus=\${ANTHROPIC_DEFAULT_OPUS_MODEL:-unset} sonnet=\${ANTHROPIC_DEFAULT_SONNET_MODEL:-unset}" >> '${models}'\n`;
  write(dir, 'stub/claude', `#!/bin/sh\necho "start ttl=\${CLAUDE_CODE_PROMPT_CACHE_TTL:-unset}" >> '${log}'\n${logModels}sleep 1\necho end >> '${log}'\n`);
  chmodSync(join(dir, 'stub/claude'), 0o755);
  // A caller TTL of 1h: the driver sets its own.
  return { dir, log, models, env: { PATH: `${join(dir, 'stub')}:${process.env.PATH ?? ''}`, CLAUDE_CODE_PROMPT_CACHE_TTL: '1h' } };
}

function driver(box: Sandbox, args: string[], out = join(box.dir, 'out')) {
  return spawnSync(process.execPath, [join(box.dir, 'scripts/eval-suite.ts'), '--out', out, ...args], {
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

// The variables that say which model the names `opus` and `sonnet` mean; unset, the installed Claude Code decides.
const MODELS_5_6 = 'session=claude-opus-5-6 opus=claude-opus-5-6 sonnet=claude-sonnet-5-6';
const CALLERS = [
  { caller: 'sets no model for the names', opus: undefined, sonnet: undefined },
  { caller: 'sets another version for the names', opus: 'claude-opus-5-5', sonnet: 'claude-sonnet-5-5' },
];

for (const { caller, opus, sonnet } of CALLERS) {
  test(`Q-036.AC-01: with no --model, each case starts its session on claude-opus-5-6, and the agent names opus and sonnet mean claude-opus-5-6 and claude-sonnet-5-6, when the caller ${caller}`, () => {
    const box = sandbox();
    box.env = { ...box.env, ANTHROPIC_DEFAULT_OPUS_MODEL: opus, ANTHROPIC_DEFAULT_SONNET_MODEL: sonnet };
    const result = driver(box, ['--cap', '100', '--runs', '1', 'a', 'b']);
    const started = existsSync(box.models) ? readFileSync(box.models, 'utf8').trim().split('\n') : [];
    assert.deepEqual(started, [MODELS_5_6, MODELS_5_6], `${result.stdout}${result.stderr}`);
  });
}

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

// --- Q-037.AC-01: no case runs with its results in evals/ ---

function assertRefused(box: Sandbox, result: ReturnType<typeof driver>): void {
  assert.deepEqual(logLines(box), [], 'a case started');
  assert.equal(result.status, 2, `${result.stdout}${result.stderr}`);
  assert.ok(result.stderr.includes('eval-results/<run>'), result.stderr);
}

const IN_EVALS: { name: string; out: (dir: string) => string }[] = [
  { name: 'evals/ itself', out: () => 'evals/' },
  { name: 'a folder in evals/', out: () => 'evals/results/x' },
  { name: 'an absolute path in evals/', out: (dir) => join(dir, 'evals/results/x') },
  { name: 'a path that leads back into evals/', out: () => 'eval-results/../evals/x' },
];

for (const { name, out } of IN_EVALS) {
  test(`Q-037.AC-01: a run with ${name} as --out starts no case, exits with code 2, and names eval-results/<run>`, () => {
    const box = sandbox();
    assertRefused(box, driver(box, ['--cap', '100', '--runs', '1', 'a'], out(box.dir)));
  });
}

test('Q-037.AC-01: a --reach run with an --out folder in evals/ starts no case, exits with code 2, and names eval-results/<run>', () => {
  const box = sandbox();
  write(box.dir, 'evals/_fixture/sample.sh', '');
  sh(box.dir, 'init', '-q');
  sh(box.dir, 'add', 'evals');
  sh(box.dir, '-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'test: cases');
  write(box.dir, 'evals/a/case.yaml', 'name: a\nprompt: changed\n');
  assertRefused(box, driver(box, ['--cap', '100', '--runs', '1', '--reach', 'HEAD'], 'evals/results/x'));
});

for (const out of ['eval-results/x', 'evals-old/x']) {
  test(`Q-037.AC-01: a run with --out ${out}, beside evals/, starts its case`, () => {
    const box = sandbox();
    const result = driver(box, ['--cap', '100', '--runs', '1', 'a'], out);
    assert.deepEqual(logLines(box), ['start ttl=5m', 'end'], `${result.stdout}${result.stderr}`);
  });
}
