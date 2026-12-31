import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, read, sh, tempDir, write } from './helpers.ts';

// The eval suite driver run as a process, in a sandbox copy of the repo: its scripts, a link to
// node_modules, and eval cases a, b, c, and d, so the driver writes no file of this repo (its
// reach map). A stub `claude` on PATH logs one `start ttl=<prompt cache TTL>` line per case,
// waits a second, then logs `end`; it writes no result. In a second log, it writes one line per case with
// its `--model` argument and the models that its environment gives the agent names `opus` and `sonnet`.
// In a third log, it writes one line per case with its settings for the agents of an agent.
interface Sandbox { dir: string; log: string; models: string; nested: string; env: Record<string, string | undefined> }

function sandbox(): Sandbox {
  const dir = tempDir('specstral-driver-');
  mkdirSync(join(dir, 'scripts'));
  for (const f of ['eval-suite.ts', 'eval-reach.ts', 'build.ts']) copyFileSync(join(ROOT, 'scripts', f), join(dir, 'scripts', f));
  copyFileSync(join(ROOT, 'package.json'), join(dir, 'package.json'));
  symlinkSync(join(ROOT, 'node_modules'), join(dir, 'node_modules'));
  for (const c of ['a', 'b', 'c', 'd']) write(dir, `evals/${c}/case.yaml`, `name: ${c}\n`);
  const log = join(dir, 'claude.log');
  const models = join(dir, 'models.log');
  const nested = join(dir, 'nested.log');
  const logModels = `model=unset\nprev=\nfor arg in "$@"; do\n  [ "$prev" = --model ] && model=$arg\n  [ "$prev" = --case ] && case=$arg\n  prev=$arg\ndone\necho "session=$model opus=\${ANTHROPIC_DEFAULT_OPUS_MODEL:-unset} sonnet=\${ANTHROPIC_DEFAULT_SONNET_MODEL:-unset}" >> '${models}'\n`;
  const logNested = `echo "$case forward=\${CLAUDE_CODE_FORWARD_SUBAGENT_TEXT:-unset} depth=\${CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH:-unset} background=\${CLAUDE_AUTO_BACKGROUND_TASKS:-unset}" >> '${nested}'\n`;
  write(dir, 'stub/claude', `#!/bin/sh\necho "start ttl=\${CLAUDE_CODE_PROMPT_CACHE_TTL:-unset}" >> '${log}'\n${logModels}${logNested}sleep 1\necho end >> '${log}'\n`);
  chmodSync(join(dir, 'stub/claude'), 0o755);
  // A caller TTL of 1h: the driver sets its own.
  return { dir, log, models, nested, env: { PATH: `${join(dir, 'stub')}:${process.env.PATH ?? ''}`, CLAUDE_CODE_PROMPT_CACHE_TTL: '1h' } };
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

// .specstral/architecture/evals.md ## Run: without the first setting, the trace holds no call of the agents that a
// review lead starts, so the canary graders pass blind; the second one is the condition of one case. The third one moves each agent to the
// background after 2 minutes, which is not the default.
for (const { caller, forward, depth, background } of [
  { caller: 'sets none of them', forward: undefined, depth: undefined, background: undefined },
  { caller: 'sets other values', forward: '0', depth: '1', background: '1' },
]) {
  test(`M-053: each case records the calls inside every agent and moves no agent to the background, and only review-lead-no-agents forbids an agent to start agents, when the caller ${caller}`, () => {
    const box = sandbox();
    write(box.dir, 'evals/review-lead-no-agents/case.yaml', 'name: review-lead-no-agents\n');
    box.env = { ...box.env, CLAUDE_CODE_FORWARD_SUBAGENT_TEXT: forward, CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH: depth, CLAUDE_AUTO_BACKGROUND_TASKS: background };
    const result = driver(box, ['--cap', '100', '--runs', '1', 'a', 'review-lead-no-agents']);
    const started = existsSync(box.nested) ? readFileSync(box.nested, 'utf8').trim().split('\n').sort() : [];
    assert.deepEqual(started, ['a forward=1 depth=unset background=unset', 'review-lead-no-agents forward=1 depth=1 background=unset'], `${result.stdout}${result.stderr}`);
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

// --- Q-041.AC-05: the driver says where the changed reach map goes, each time that it updates the map ---

// A finished run of case a in the result folder out, with a kept trace that reads one plugin file.
function recordedRun(box: Sandbox): void {
  write(box.dir, 'plugin/references/close.md', '# Close\n');
  const command = `cat ${join(box.dir, 'plugin/references/close.md')}`;
  write(box.dir, 'trace.jsonl', `${JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Bash', input: { command } }] } })}\n`);
  const run = { score: 0.5, costUsd: 0.1, durationSeconds: 5, startedAt: '2026-03-01T10:00:00Z', tracePath: join(box.dir, 'trace.jsonl') };
  write(box.dir, 'out/a/aggregate-result.json', JSON.stringify({ costUsd: 0.1, startedAt: '2026-03-01T10:00:00Z', cases: [{ name: 'a', arms: { with: [run] }, aggregates: { score: 0.5 } }] }));
}

for (const { name, args } of [
  { name: 'a run of a case', args: ['--cap', '100', '--runs', '1', 'b'] },
  { name: '--map', args: ['--map'] },
  { name: '--clean', args: ['--clean'] },
]) {
  test(`Q-041.AC-05: after ${name}, the driver says that the changed reach map goes in the next work commit before the push, else in the close commit, which then has no skip marker`, () => {
    const box = sandbox();
    recordedRun(box);
    const result = driver(box, args);
    const all = `${result.stdout}${result.stderr}`;
    assert.match(read(box.dir, 'evals/reach-map.json'), /references\/close\.md/, all);
    const rule = all.replace(/\s+/g, ' ');
    assert.match(rule, /\bnext work commit\b[^.;]*\bbefore\b[^.;]*\bpush/, 'the output does not name the next work commit before the push');
    assert.match(rule, /\bnext work commit\b.*\b(?:else|otherwise)\b[^.]*\bclose commit\b/, 'the output does not name the close commit as the other place');
    assert.match(rule, /\bclose commit\b.*\b(?:no|without(?: the| a)?|not(?: have)?(?: the| a)?) skip marker\b/, 'the output does not say that this close commit has no skip marker');
  });
}
