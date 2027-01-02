import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { CaseInfo, Change, HubMap, ReachInput, ReachMap, RecordedRun } from '../scripts/eval-reach.ts';
import * as suite from '../scripts/eval-suite.ts';
import { ROOT, tempDir } from './helpers.ts';

// The heavy tier of .specstral/architecture/eval-reach.md (Q-009): in the smoke suite, a rule that also reaches a
// case without the tag `heavy` skips a heavy case, unless the rule is narrow. `reachRun` gives what
// `node scripts/eval-suite.ts --reach <base> --tag <tag> --dry-run` prints (`lines`) and the cases it runs (`cases`).

const TOOLS = ['../../plugin', '../../scripts/eval-tools'];
function info(name: string, command: string, o: Partial<CaseInfo> = {}): CaseInfo {
  return { name, command, tags: [], states: [], fixtureDirs: [], plugins: TOOLS, pubhost: false, gh: false, resultRefuse: false, ...o };
}
function mapOf(entries: Record<string, Partial<RecordedRun>>): ReachMap {
  const cases: Record<string, RecordedRun[]> = {};
  for (const [name, r] of Object.entries(entries)) cases[name] = [{ run: `r/${name}#1`, at: '2026-01-01', cost: 1, secs: 10, files: [], agents: [], verbs: [], ...r }];
  return { cases };
}

const CASES = [
  info('build-light', 'build', { tags: ['core'], states: ['built'] }),
  info('build-strict', 'build', { tags: ['heavy'], states: ['built'] }),
  info('review-light', 'review', { states: ['setup'] }),
  info('review-resec-strict', 'review', { states: ['setup'] }),
  info('review-panel', 'review', { tags: ['heavy'], states: ['setup'], fixtureDirs: ['panel'] }),
  info('quick-strict', 'quick', { tags: ['heavy'], states: ['setup'] }),
];
const BOTH = ['references/review.md', 'references/start.md'];
const MAP = mapOf({
  'build-light': { cost: 2, files: BOTH, agents: ['reviewer'], verbs: ['status', 'new M'] },
  'build-strict': { cost: 9, files: BOTH, agents: ['reviewer', 'checker'], verbs: ['status', 'new M'] },
  'review-light': { cost: 1, files: BOTH, agents: ['reviewer'], verbs: ['status'] },
  'review-resec-strict': { cost: 2, files: BOTH, agents: ['reviewer'], verbs: ['status'] },
  'review-panel': { cost: 6, files: BOTH, agents: ['reviewer', 'verifier'], verbs: ['status'] },
  'quick-strict': { cost: 3, files: ['references/start.md'], agents: ['checker'], verbs: ['status', 'new Q'] },
});
const HUBS: HubMap = { 'references/start.md': [{ bullet: 'Run status', lines: ['- Run status'], cases: ['review-panel'] }] };
// Line 5 runs in the state `built` only.
const SAMPLE = ['#!/usr/bin/env bash', 'state="${1:-}"', 'case "$state" in', '  setup | built) ;;', 'esac', '[ "$state" = setup ] && exit 0', 'echo built'].join('\n');
const BUILT_LINE = 7;

const plus = (path: string, ...texts: string[]): Change => ({ path, lines: texts.map((text, i) => ({ sign: '+', text, line: i + 1 })) });
const HEAVY = ['build-strict', 'quick-strict', 'review-panel'];

function run(changes: Change[], tag = 'smoke', cases: CaseInfo[] = CASES): { cases: string[]; lines: string[]; skipped: string } {
  const input: ReachInput = { changes, cases, map: MAP, hubs: HUBS, sampleText: SAMPLE };
  const r = suite.reachRun(input, { base: 'v1.0.0', tag, runs: 1, core: false });
  return { cases: [...r.cases].sort(), lines: r.lines, skipped: r.lines.filter((l) => /^skipped heavy\b/.test(l)).join('\n') };
}
// The line of the case list for one case: its name first.
const listed = (lines: string[], name: string): string | undefined => lines.find((l) => l.startsWith(`${name} `));

test('Q-009.AC-01: a smoke reach leaves out a heavy case that only broad rules reach beside a lighter case, and names it in the skipped heavy line', () => {
  const broad: [string, Change, string[], string[]][] = [
    ['the skill file of its command', plus('plugin/skills/build/SKILL.md', 'x'), ['build-light'], ['build-strict']],
    ['a reference line that names no command or topic', plus('plugin/references/review.md', 'plain line'), ['build-light', 'review-light', 'review-resec-strict'], ['build-strict', 'review-panel']],
    ['a reference line that names only a command', plus('plugin/references/review.md', '- In `build`, x.'), ['build-light'], ['build-strict']],
    ['an agent file line', plus('plugin/agents/reviewer.md', 'x'), ['build-light', 'review-light', 'review-resec-strict'], ['build-strict', 'review-panel']],
    ['a hub line of no entry', plus('plugin/references/start.md', '- A new bullet'), ['build-light', 'review-light', 'review-resec-strict'], HEAVY],
    ['a CLI template', plus('plugin/templates/milestone-spec.md', 'x'), ['build-light'], ['build-strict']],
    ['a CLI command file', plus('src/commands/new.ts', 'x'), ['build-light'], ['build-strict', 'quick-strict']],
    ['the eval tools', plus('scripts/eval-tools/user/server.ts', 'x'), ['build-light', 'review-light', 'review-resec-strict'], HEAVY],
  ];
  for (const [rule, change, kept, skipped] of broad) {
    const r = run([change]);
    assert.deepEqual(r.cases, kept, rule);
    for (const name of skipped) {
      assert.equal(listed(r.lines, name), undefined, `${rule}: ${name} is in the case list`);
      assert.match(r.skipped, new RegExp(`\\b${name}\\b`), `${rule}: ${name} is not in the skipped heavy line`);
    }
  }
});

test('Q-009.AC-01: the skipped heavy line gives the recorded cost of the skipped cases for the runs', () => {
  const one = run([plus('plugin/skills/build/SKILL.md', 'x')]);
  assert.match(one.skipped, /\$9\.00/);
  const input: ReachInput = { changes: [plus('plugin/references/start.md', '- A new bullet')], cases: CASES, map: MAP, hubs: HUBS, sampleText: SAMPLE };
  const three = suite.reachRun(input, { base: 'v1.0.0', tag: 'smoke', runs: 3, core: false }).lines.filter((l) => /^skipped heavy\b/.test(l)).join('\n');
  // build-strict 9 + review-panel 6 + quick-strict 3, at 3 runs.
  assert.match(three, /\$54\.00/);
});

test('Q-009.AC-02: a smoke reach lists a heavy case that a narrow rule reaches, with its rules', () => {
  const narrow: [string, Change[], string[]][] = [
    ['its own files', [plus('evals/build-strict/scaffold.sh', 'x')], ['build-strict']],
    ['its fixture folder', [plus('evals/_fixture/panel/a.ts', 'x')], ['review-panel']],
    ['a sample.sh line of its state', [{ path: 'evals/_fixture/sample.sh', lines: [{ sign: '+', text: 'x', line: BUILT_LINE }] }], ['build-light', 'build-strict']],
    ['a hub-map entry that names it', [plus('plugin/references/start.md', '- Run status: more')], ['build-light', 'review-panel']],
    ['a changed line with a topic that its name holds', [plus('plugin/references/review.md', '- In a strict unit, x.')], ['build-strict', 'review-resec-strict']],
  ];
  for (const [rule, changes, expected] of narrow) {
    const r = run(changes);
    assert.deepEqual(r.cases, expected, rule);
    for (const name of expected.filter((n) => HEAVY.includes(n))) assert.match(listed(r.lines, name) ?? '', /\S\s+\S/, `${rule}: ${name} has no line with its rules`);
    assert.equal(r.skipped, '', rule);
  }
  // A narrow rule keeps the case when a broad rule of the same change would skip it.
  const mixed = run([plus('plugin/skills/build/SKILL.md', 'x'), plus('evals/build-strict/case.yaml', 'x')]);
  assert.deepEqual(mixed.cases, ['build-light', 'build-strict']);
  assert.equal(mixed.skipped, '');
});

test('Q-009.AC-02: a smoke reach lists a heavy case with no recorded run', () => {
  const cases = [...CASES, info('review-new', 'review', { tags: ['heavy'] })];
  const r = run([plus('plugin/skills/build/SKILL.md', 'x')], 'smoke', cases);
  assert.deepEqual(r.cases, ['build-light', 'review-new']);
  assert.doesNotMatch(r.skipped, /review-new/);
});

test('Q-009.AC-02: a smoke reach lists the heavy cases of a rule that reaches no case without the tag', () => {
  assert.deepEqual(run([plus('plugin/skills/quick/SKILL.md', 'x')]).cases, ['quick-strict']);
  const checker = run([plus('plugin/agents/checker.md', 'x')]);
  assert.deepEqual(checker.cases, ['build-strict', 'quick-strict']);
  assert.equal(checker.skipped, '');
});

test('Q-009.AC-02: with a tag other than smoke, a heavy case is reached as a case without the tag, and no line names a skip', () => {
  for (const tag of ['full', 'core']) {
    const r = run([plus('plugin/skills/build/SKILL.md', 'x'), plus('plugin/references/start.md', '- A new bullet')], tag);
    assert.deepEqual(r.cases, [...CASES.map((c) => c.name)].sort(), tag);
    assert.equal(r.skipped, '', tag);
  }
});

test('Q-009.AC-03: the eval-case check fails and names the case file of a case with both the core and the heavy tag', () => {
  const dir = tempDir('specstral-heavy-evals-');
  const tagged = (name: string, tags: string): void => {
    mkdirSync(join(dir, name));
    writeFileSync(join(dir, name, 'case.yaml'), readFileSync(join(ROOT, 'evals', name, 'case.yaml'), 'utf8').replace(/^tags:.*$/m, `tags: [${tags}]`));
  };
  tagged('build-lean', 'smoke, full, core, heavy');
  tagged('plan-design', 'smoke, full, heavy');
  tagged('plan-first-initiative', 'smoke, full, core');
  const check = (): { status: number | null; output: string } => {
    const r = spawnSync(process.execPath, [join(ROOT, 'scripts/check-evals.ts'), dir], { cwd: ROOT, encoding: 'utf8' });
    return { status: r.status, output: r.stdout + r.stderr };
  };
  const bad = check();
  assert.equal(bad.status, 1);
  const line = bad.output.split('\n').find((l) => l.includes('build-lean/case.yaml')) ?? '';
  assert.match(line, /\bcore\b/);
  assert.match(line, /\bheavy\b/);
  assert.doesNotMatch(bad.output, /plan-design\/case\.yaml|plan-first-initiative\/case\.yaml/);
  // Without the heavy tag on the core case, the same folder passes.
  writeFileSync(join(dir, 'build-lean', 'case.yaml'), readFileSync(join(ROOT, 'evals', 'build-lean', 'case.yaml'), 'utf8'));
  assert.equal(check().status, 0);
});
