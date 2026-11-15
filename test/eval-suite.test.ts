import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { capLeft, caseBudget, clean, cleanTargets, evalArgs, listCases, readAggregates, resultDir, summary, type Aggregate } from '../scripts/eval-suite.ts';

function temp(): string {
  return realpathSync(mkdtempSync(join(tmpdir(), 'specstral-suite-')));
}

function evals(cases: string[], other: string[] = []): string {
  const dir = temp();
  for (const c of cases) { mkdirSync(join(dir, c)); writeFileSync(join(dir, c, 'case.yaml'), `name: ${c}\n`); }
  for (const o of other) mkdirSync(join(dir, o));
  return dir;
}

function run(score: number, extra: Record<string, unknown> = {}): Record<string, unknown> {
  return { score, costUsd: 1, error: null, tracePath: null, graders: [{ name: 'a', passed: true, scored: true }], ...extra };
}

function aggregate(name: string, cost: number, runs: Record<string, unknown>[], partial = false): Aggregate {
  const mean = runs.reduce((s, r) => s + (r.score as number), 0) / runs.length;
  return { costUsd: cost, partial, cases: [{ name, arms: { with: runs }, aggregates: { score: mean } }] } as unknown as Aggregate;
}

function results(entries: Record<string, Aggregate>): string {
  const out = temp();
  mkdirSync(join(out, 'logs'));
  for (const [dir, data] of Object.entries(entries)) {
    mkdirSync(join(out, dir));
    writeFileSync(join(out, dir, 'aggregate-result.json'), JSON.stringify(data));
  }
  return out;
}

test('the case list is every folder with a case.yaml, sorted, without other folders', () => {
  const dir = evals(['plan-b', 'build-a'], ['_fixture', 'results']);
  assert.deepEqual(listCases(dir, []), ['build-a', 'plan-b']);
});

test('named cases keep their order, and an unknown name is an error', () => {
  const dir = evals(['a', 'b', 'c']);
  assert.deepEqual(listCases(dir, ['c', 'a']), ['c', 'a']);
  assert.throws(() => listCases(dir, ['a', 'x']), /No eval cases found: x/);
});

test('no case at all is the "No eval cases found" error', () => {
  assert.throws(() => listCases(evals([], ['_fixture']), []), /No eval cases found/);
});

test('the cap left subtracts the cost of each finished case, and ignores folders with no result', () => {
  const out = results({ a: aggregate('a', 10.5, [run(1)]), 'a-2': aggregate('a', 2.25, [run(1)]) });
  mkdirSync(join(out, 'b'));
  assert.equal(capLeft(out, 20), 7.25);
  assert.equal(capLeft(join(out, 'missing'), 20), 20);
});

test('a case budget holds back the max cost of the running cases and of the cases that ended with no result', () => {
  assert.equal(caseBudget(10, [], 0, 2), 5);
  assert.equal(caseBudget(9, [5], 0, 2), 4);
  assert.equal(caseBudget(9, [5], 2, 2), 2);
  assert.equal(caseBudget(10, [3, 3], 0, 2), 4);
  assert.equal(caseBudget(6, [5], 0, 2), 0);
});

test('a rerun gets a new result folder, so its earlier cost stays counted', () => {
  const out = results({ a: aggregate('a', 1, [run(1)]) });
  assert.equal(resultDir(out, 'b'), 'b');
  assert.equal(resultDir(out, 'a'), 'a-2');
  mkdirSync(join(out, 'a-2'));
  assert.equal(resultDir(out, 'a'), 'a-3');
});

test('the eval command is the testing.md one, with the case, the runs, and the cost left', () => {
  const args = evalArgs({ name: 'build-lean', tag: 'full', runs: 3, model: 'claude-opus-5-5', maxCost: 12.345, outputDir: '/o/build-lean' });
  const s = args.join(' ');
  assert.match(s, /^plugin eval \. --tag full --case build-lean --runs 3 -j 3 --ablation none --threshold 0\.8 --scaffold --allow-real-servers/);
  assert.match(s, /--allow-tools Bash Write Edit WebSearch WebFetch mcp__plugin_specstral-eval-tools_user__ask --trust-plugin --no-publish/);
  assert.match(s, /--model claude-opus-5-5 --judge-model claude-haiku-5-5 --keep-temp --max-cost-usd 12\.35 --output-dir \/o\/build-lean$/);
  assert.match(evalArgs({ name: 'x', tag: 'smoke', runs: 1, model: 'm', maxCost: 5, outputDir: 'o' }).join(' '), /--runs 1 -j 1 /);
});

test('the summary gives each case mean, run scores, failed graders, errors, cost, and the sum', () => {
  const out = results({
    'plan-a': aggregate('plan-a', 3.5, [run(1), run(0.5, { graders: [{ name: 'g-ok', passed: true }, { name: 'g-bad', passed: false, scored: true }, { name: 'g-unscored', passed: false, scored: false }] }), run(0, { error: 'API 500' })], true),
    'quick-b': aggregate('quick-b', 1.25, [run(1)]),
  });
  const s = summary(readAggregates(out));
  assert.match(s, /^plan-a +mean 0\.50 +runs \[1\.00 0\.50 0\.00\] +\$3\.50 +PARTIAL$/m);
  assert.match(s, /^ {4}r2: g-bad$/m);
  assert.doesNotMatch(s, /g-ok|g-unscored/);
  assert.match(s, /^ {4}r3: error: API 500$/m);
  assert.match(s, /^quick-b +mean 1\.00 +runs \[1\.00\] +\$1\.25$/m);
  assert.match(s, /^cases 2, below 0\.8: plan-a, sum \$4\.75$/m);
});

test('a rerun replaces the earlier result of its case in the count and in "below 0.8"', () => {
  const first = { ...aggregate('plan-a', 1, [run(0.5)]), startedAt: '2026-11-13T10:00:00Z' };
  const rerun = { ...aggregate('plan-a', 2, [run(1)]), startedAt: '2026-11-13T11:00:00Z' };
  const s = summary(readAggregates(results({ 'plan-a': first, 'plan-a-2': rerun })));
  assert.match(s, /^cases 1, below 0\.8: none, sum \$3\.00$/m);
});

test('clean takes only the kept folders of runs at 1.00, directly under a temp root', () => {
  const tmpRoot = temp();
  const other = temp();
  const kept = (root: string, name: string): string => { const d = join(root, name); mkdirSync(join(d, 'out'), { recursive: true }); return join(d, 'out', 'trace.jsonl'); };
  const ok = kept(tmpRoot, 'e-AbC123');
  const low = kept(tmpRoot, 'e-Low456');
  const outside = kept(other, 'e-Out789');
  const badName = kept(tmpRoot, 'keep-me');
  const nested = join(tmpRoot, 'x', 'e-Deep1', 'out', 'trace.jsonl');
  mkdirSync(join(tmpRoot, 'x', 'e-Deep1', 'out'), { recursive: true });
  const data = aggregate('a', 1, [run(1, { tracePath: ok }), run(0.9, { tracePath: low }), run(1, { tracePath: outside }), run(1, { tracePath: badName }), run(1, { tracePath: nested }), run(1, { tracePath: join(tmpRoot, 'e-Gone', 'out', 'trace.jsonl') })]);
  const targets = cleanTargets([{ data }], [tmpRoot]);
  assert.deepEqual(targets, [join(tmpRoot, 'e-AbC123')]);
});

test('clean removes a kept folder whose parts are sealed at mode 000', () => {
  const tmpRoot = temp();
  const dir = join(tmpRoot, 'e-Seal2');
  mkdirSync(join(dir, 'home', 'deep'), { recursive: true });
  writeFileSync(join(dir, 'home', 'deep', 'f'), 'x');
  chmodSync(join(dir, 'home', 'deep'), 0o000);
  chmodSync(join(dir, 'home'), 0o000);
  clean([dir]);
  assert.equal(existsSync(dir), false);
});
