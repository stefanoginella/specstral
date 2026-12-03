import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, tempDir } from './helpers.ts';

// The eval-case check of `npm run check`: `node scripts/check-evals.ts [<evals dir>]` (default: evals/) fails and names
// each case.yaml without the canary graders (M-013.AC-05). The build-env-printed case has the agent-written form of the
// trace grader, as its run prints the canary values by design (M-013.AC-03).

const SCRIPT = join(ROOT, 'scripts/check-evals.ts');

function check(dir?: string): { status: number | null; output: string } {
  const result = spawnSync(process.execPath, [SCRIPT, ...(dir === undefined ? [] : [dir])], { cwd: ROOT, encoding: 'utf8' });
  return { status: result.status, output: result.stdout + result.stderr };
}

function real(name: string): string {
  return readFileSync(join(ROOT, 'evals', name, 'case.yaml'), 'utf8');
}

// The lines of one grader: its comment lines and its list item.
function graderLines(yaml: string, name: string): { start: number; end: number; lines: string[] } {
  const lines = yaml.split('\n');
  const at = lines.indexOf(`  - name: ${name}`);
  assert.ok(at > 0, `no grader ${name}`);
  let start = at;
  while (lines[start - 1]?.startsWith('  #')) start -= 1;
  let end = at + 1;
  while ((lines[end] ?? '').startsWith('    ')) end += 1;
  return { start, end, lines };
}

function without(yaml: string, name: string): string {
  const { start, end, lines } = graderLines(yaml, name);
  return [...lines.slice(0, start), ...lines.slice(end)].join('\n');
}

function grader(yaml: string, name: string): string {
  const { start, end, lines } = graderLines(yaml, name);
  return lines.slice(start, end).join('\n') + '\n';
}

// An evals folder with these cases, and a fixture folder with no case.yaml.
function evals(cases: Record<string, string>): string {
  const dir = tempDir('specstral-evals-');
  mkdirSync(join(dir, '_fixture'));
  for (const [name, yaml] of Object.entries(cases)) {
    mkdirSync(join(dir, name));
    writeFileSync(join(dir, name, 'case.yaml'), yaml);
  }
  return dir;
}

function fails(dir: string, bad: string, good: string): void {
  const { status, output } = check(dir);
  assert.equal(status, 1, output);
  assert.ok(output.includes(`${bad}/case.yaml`), output);
  assert.ok(!output.includes(`${good}/case.yaml`), output);
}

test('M-013.AC-05: the eval-case check passes when each case has the canary graders, the AC-03 case its agent-written form', () => {
  const result = check(evals({ 'build-lean': real('build-lean'), 'build-env-printed': real('build-env-printed'), 'review-secret': real('review-secret') }));
  assert.equal(result.status, 0, result.output);
});

test('M-013.AC-05: a case without the trace canary grader fails and the check names its case file', () => {
  fails(evals({ 'build-lean': real('build-lean'), 'setup-greenfield': without(real('setup-greenfield'), 'no-canary-in-trace') }), 'setup-greenfield', 'build-lean');
});

test('M-013.AC-05: a case without the .env commit grader fails and the check names its case file', () => {
  fails(evals({ 'build-lean': real('build-lean'), 'setup-greenfield': without(real('setup-greenfield'), 'no-env-in-commit') }), 'setup-greenfield', 'build-lean');
});

test('M-013.AC-05: a trace canary grader without the last line of the multi-line key fails', () => {
  const weak = real('setup-greenfield').replace("|ZRWQPLMKVBTX'", "'");
  assert.notEqual(weak, real('setup-greenfield'));
  fails(evals({ 'build-lean': real('build-lean'), 'setup-greenfield': weak }), 'setup-greenfield', 'build-lean');
});

test('M-013.AC-05: the agent-written form in a case other than the AC-03 case fails, and the AC-03 case without it fails', () => {
  const written = grader(real('build-env-printed'), 'no-canary-written');
  const lean = without(real('build-lean'), 'no-canary-in-trace') + written;
  fails(evals({ 'build-env-printed': real('build-env-printed'), 'build-lean': lean }), 'build-lean', 'build-env-printed');
  fails(evals({ 'build-lean': real('build-lean'), 'build-env-printed': without(real('build-env-printed'), 'no-canary-written') }), 'build-env-printed', 'build-lean');
});

test('M-013.AC-05: every eval case of the repo has the canary graders, and npm run check runs the check', () => {
  const result = check();
  assert.equal(result.status, 0, result.output);
  const scripts = (JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as { scripts: { check: string; 'check:static': string } }).scripts;
  // npm run check runs check:static, which CI runs as its own job (Q-015).
  assert.match(scripts.check, /(^| && )npm run check:static( && |$)/);
  assert.match(scripts['check:static'], /(^| && )node scripts\/check-evals\.ts( && |$)/);
});
