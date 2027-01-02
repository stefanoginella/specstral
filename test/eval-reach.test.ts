import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  addRun, caseInfo, coreProblems, hubEntry, hubProblems, parseDiff, readMap, reach, sampleStates, scopeLine, stateGuards,
  statesOfLines, statesReadingDir, traceReads, writeMap,
  type CaseInfo, type Change, type HubMap, type ReachMap, type RecordedRun,
} from '../scripts/eval-reach.ts';
import { mapRuns, reachPlan } from '../scripts/eval-suite.ts';
import { ROOT, tempDir } from './helpers.ts';

// The eval reach of .specstral/architecture/eval-reach.md: the reach map from kept traces, the hub map, the core
// cases, and the cases that a change reaches.

const FILES = new Set(['references/start.md', 'references/review.md', 'references/agents.md', 'agents/reviewer.md', 'skills/build/SKILL.md', 'templates/report.md']);

function toolUse(name: string, input: Record<string, unknown>, parent: string | null = null): string {
  return JSON.stringify({ type: 'assistant', parent_tool_use_id: parent, message: { content: [{ type: 'tool_use', name, input }] } });
}

test('a trace gives the plugin files read, the agents spawned, and the verbs run, also inside an agent', () => {
  const trace = [
    toolUse('Read', { file_path: '/repo/plugin/references/start.md' }),
    toolUse('Bash', { command: 'cd /repo/plugin/references && cat review.md agents.md; specstral status M-001' }),
    toolUse('Bash', { command: 'specstral new M --title x && specstral set M-001 defined' }),
    toolUse('Skill', { skill: 'specstral:build' }),
    toolUse('Agent', { subagent_type: 'specstral:reviewer', prompt: 'Read /other/plugin/templates/report.md.' }),
    toolUse('Read', { file_path: '/repo/plugin/agents/checker.md' }, 'toolu_1'),
    toolUse('Read', { file_path: '/repo/src/cli.ts' }),
    JSON.stringify({ type: 'user', message: { content: [{ type: 'tool_result', content: '/repo/plugin/references/close.md' }] } }),
    'not json "tool_use"',
  ].join('\n');
  assert.deepEqual(traceReads(trace, FILES), {
    files: ['references/agents.md', 'references/review.md', 'references/start.md', 'skills/build/SKILL.md', 'templates/report.md'],
    agents: ['reviewer'],
    verbs: ['new M', 'set', 'status'],
  });
});

test('a trace gives the target verb of an ad-hoc review as a verb run (M-015 F-17)', () => {
  const trace = toolUse('Bash', { command: "specstral target 'feature-tags'" });
  assert.deepEqual(traceReads(trace, FILES).verbs, ['target']);
});

test('a trace gives the result verb of a saved review result as a verb run, and a change of its command file reaches that case', () => {
  const { verbs } = traceReads(toolUse('Bash', { command: "specstral result add M-001 review-1 reviewer 'combined' <<'SPECSTRAL_RESULT'\nNo findings.\nSPECSTRAL_RESULT" }, 'toolu_1'), FILES);
  assert.deepEqual(verbs, ['result']);
  const map = mapOf({ 'build-a': { verbs }, 'setup-a': { verbs: ['status'] } });
  const cases = [info('build-a', 'build'), info('setup-a', 'setup', { tags: ['core'] })];
  assert.deepEqual([...reach({ changes: [plus('src/commands/result.ts', 'x')], cases, map, hubs: HUBS, sampleText: SAMPLE }).keys()], ['build-a']);
});

function run(id: string, at: string, files: string[] = ['references/start.md']): RecordedRun {
  return { run: id, at, cost: 1, secs: 10, files, agents: [], verbs: ['status'] };
}

test('the map keeps the 3 newest runs of a case and replaces a run with the same ID', () => {
  const map: ReachMap = { cases: {} };
  addRun(map, 'a', run('r/a#1', '2026-01-01'));
  addRun(map, 'a', run('r/a#2', '2026-01-03'));
  addRun(map, 'a', run('r/a#3', '2026-01-02'));
  addRun(map, 'a', run('r/a#4', '2026-01-04'));
  addRun(map, 'a', run('r/a#2', '2026-01-03', ['references/review.md']));
  assert.deepEqual(map.cases.a!.map((r) => r.run), ['r/a#4', 'r/a#2', 'r/a#3']);
  assert.deepEqual(map.cases.a![1]!.files, ['references/review.md']);
  const dir = tempDir('specstral-reach-');
  writeMap(join(dir, 'm.json'), map);
  assert.deepEqual(readMap(join(dir, 'm.json')), map);
  assert.equal(readFileSync(join(dir, 'm.json'), 'utf8').split('\n').filter((l) => l.includes('"run"')).length, 3);
});

test('a case file gives its command, tags, states, fixture folders, plugins, pubhost use, and gh stub use', () => {
  const c = caseInfo('x', 'tags: [smoke, full, core]\nplugins: ["../../plugin", "../../scripts/eval-tools"]\nexecution:\n  prompt: "/specstral:build M-001"\n# pubhost log\n', 'exec bash "$(dirname "$0")/../_fixture/sample.sh" landing-defined\ncp -R ../_fixture/workspace/. .\n');
  assert.deepEqual(c, { name: 'x', command: 'build', tags: ['smoke', 'full', 'core'], states: ['landing-defined'], fixtureDirs: ['workspace'], plugins: ['../../plugin', '../../scripts/eval-tools'], pubhost: true, gh: false, resultRefuse: false });
  assert.equal(caseInfo('y', '# no gh write, no pr comment\n', 'cat > .git/eval-gh.json <<JSON\n').gh, true);
  assert.equal(caseInfo('y', '# no gh write: gh pr comment never runs\n', '').gh, false);
});

const HUBS: HubMap = {
  'references/start.md': [
    { bullet: 'frame', lines: ['# Start', '- Run'], cases: [] },
    { bullet: 'Secrets', lines: ['- Secrets:'], cases: ['b'] },
    { bullet: 'Secrets sub', lines: ['- Secrets: values'], cases: ['c'] },
  ],
};

test('a hub line takes the entry with the longest matching prefix', () => {
  assert.equal(hubEntry(HUBS['references/start.md']!, '  - Secrets: values of x')?.bullet, 'Secrets sub');
  assert.equal(hubEntry(HUBS['references/start.md']!, '- Secrets: a')?.bullet, 'Secrets');
  assert.equal(hubEntry(HUBS['references/start.md']!, '- Other'), undefined);
});

test('the hub check names a line with no entry, an entry with no line, and an unknown case', () => {
  const problems = hubProblems(HUBS, { 'references/start.md': '# Start\n\n- Run status\n- Secrets: x\n- New bullet\n' }, ['b']);
  assert.deepEqual(problems, [
    'references/start.md: no entry for the line "- New bullet"',
    'references/start.md: entry "Secrets sub" line "- Secrets: values" matches no line',
    'references/start.md: entry "Secrets sub" names no case c',
  ]);
  assert.deepEqual(hubProblems({ 'references/x.md': [] }, {}, []), ['references/x.md: no such hub file']);
});

const info = (name: string, command: string, extra: Partial<CaseInfo> = {}): CaseInfo =>
  ({ name, command, tags: ['smoke', 'full'], states: [], fixtureDirs: [], plugins: ['../../plugin', '../../scripts/eval-tools'], pubhost: false, gh: false, resultRefuse: false, ...extra });

test('each command with cases needs a core case', () => {
  assert.deepEqual(coreProblems([info('a', 'build', { tags: ['core'] }), info('b', 'build'), info('c', 'plan')]), ['no core case for plan']);
});

const SAMPLE = [
  '#!/usr/bin/env bash',
  'state="${1:-}"',
  'case "$state" in',
  '  repo | setup | brown | design-a | design-b | planned | built) ;;',
  '  *) echo usage ;;',
  'esac',
  'helper() {',
  '  cp -R "$here/uat/src" .',
  '}',
  'echo preamble',
  '[ "$state" = repo ] && exit 0',
  'if [ "$state" = brown ]; then',
  '  helper',
  '  exit 0',
  'fi',
  'cp -R "$here/setup/." .',
  'case "$state" in',
  '  design*)',
  '    echo design',
  '    exit 0',
  '    ;;',
  'esac',
  '[ "$state" = setup ] && exit 0',
  '# a comment',
  'helper',
  '[ "$state" = planned ] || [ "$state" = x ] && exit 0',
  'echo built',
].join('\n');

test('sample.sh lines run in the states that have not left with exit 0, and a function in the states of its callers', () => {
  assert.deepEqual(sampleStates(SAMPLE), ['repo', 'setup', 'brown', 'design-a', 'design-b', 'planned', 'built']);
  const g = stateGuards(SAMPLE);
  const at = (n: number): string[] | undefined => (g[n - 1] ? [...g[n - 1]!].sort() : undefined);
  assert.equal(at(4), undefined);
  assert.deepEqual(at(10), ['brown', 'built', 'design-a', 'design-b', 'planned', 'repo', 'setup']);
  assert.deepEqual(at(13), ['brown']);
  assert.deepEqual(at(16), ['built', 'design-a', 'design-b', 'planned', 'setup']);
  assert.deepEqual(at(19), ['design-a', 'design-b']);
  assert.deepEqual(at(25), ['built', 'planned']);
  assert.deepEqual(at(27), ['built']);
  assert.deepEqual([...statesOfLines(SAMPLE, [8])].sort(), ['brown', 'built', 'planned']);
  assert.deepEqual([...statesOfLines(SAMPLE, [4, 24, 1])], []);
  assert.deepEqual([...statesReadingDir(SAMPLE, 'setup')].sort(), ['built', 'design-a', 'design-b', 'planned', 'setup']);
  assert.deepEqual([...statesReadingDir(SAMPLE, 'uat')].sort(), ['brown', 'built', 'planned']);
});

test('a -U0 diff gives each changed line with its new-side line number', () => {
  const diff = [
    'diff --git a/x.md b/x.md', '--- a/x.md', '+++ b/x.md',
    '@@ -3 +3 @@', '-old', '+new',
    '@@ -9,0 +10,2 @@', '+a', '+b',
    '@@ -20 +21,0 @@', '-gone',
  ].join('\n');
  assert.deepEqual(parseDiff(diff), [{ path: 'x.md', lines: [
    { sign: '-', text: 'old', line: 3 }, { sign: '+', text: 'new', line: 3 },
    { sign: '+', text: 'a', line: 10 }, { sign: '+', text: 'b', line: 11 },
    { sign: '-', text: 'gone', line: 21 },
  ] }]);
});

test('a line names commands in backticks, or by name in a table row, and topics', () => {
  assert.deepEqual(scopeLine('- In `setup`, do x.')?.commands, ['setup']);
  assert.deepEqual(scopeLine('| `x.md` | setup, plan |')?.commands, ['setup', 'plan']);
  assert.equal(scopeLine('- Plain text with no command.'), undefined);
  assert.equal(scopeLine('- In workspace mode, x.')?.topics.length, 1);
});

function mapOf(entries: Record<string, Partial<RecordedRun>>): ReachMap {
  const cases: Record<string, RecordedRun[]> = {};
  for (const [name, r] of Object.entries(entries)) cases[name] = [{ run: `r/${name}#1`, at: '2026-01-01', cost: 1, secs: 10, files: [], agents: [], verbs: [], ...r }];
  return { cases };
}

const CASES = [
  info('build-a', 'build', { tags: ['core'], states: ['built'] }),
  info('build-workspace', 'build', { states: ['setup'] }),
  info('setup-a', 'setup', { tags: ['core'], states: ['repo'] }),
  info('plan-a', 'plan', { states: ['planned'], plugins: ['../../plugin', '../../scripts/eval-tools-noask'] }),
  info('uat-live-write', 'uat', { states: ['brown'], pubhost: true, fixtureDirs: ['workspace'] }),
  info('new-case', 'define'),
];
const MAP = mapOf({
  'build-a': { files: ['references/review.md', 'references/start.md'], agents: ['reviewer'], verbs: ['status', 'quote'] },
  'build-workspace': { files: ['references/review.md', 'references/start.md'], verbs: ['status', 'new M'] },
  'setup-a': { files: ['references/start.md'], verbs: ['status'] },
  'plan-a': { files: ['references/start.md', 'references/review.md'], verbs: ['status', 'new I'] },
  'uat-live-write': { files: ['references/start.md'], verbs: ['status'] },
});

function reached(changes: Change[]): Record<string, string[]> {
  return Object.fromEntries([...reach({ changes, cases: CASES, map: MAP, hubs: HUBS, sampleText: SAMPLE })].sort());
}
const plus = (path: string, ...texts: string[]): Change => ({ path, lines: texts.map((text, i) => ({ sign: '+', text, line: i + 1 })) });

test('a skill file reaches the cases of its command, and a new case with no recorded run joins a product change', () => {
  assert.deepEqual(reached([plus('plugin/skills/build/SKILL.md', 'x')]), {
    'build-a': ['skills/build/SKILL.md'], 'build-workspace': ['skills/build/SKILL.md'], 'new-case': ['no recorded run'],
  });
});

test('a reference line reaches its readers, narrowed by the commands and topics it names', () => {
  assert.deepEqual(Object.keys(reached([plus('plugin/references/review.md', 'plain line')])), ['build-a', 'build-workspace', 'new-case', 'plan-a']);
  assert.deepEqual(Object.keys(reached([plus('plugin/references/review.md', '- In `plan`, x.')])), ['new-case', 'plan-a']);
  assert.deepEqual(Object.keys(reached([plus('plugin/references/review.md', '- In workspace mode, x.')])), ['build-workspace', 'new-case']);
  assert.deepEqual(Object.keys(reached([plus('plugin/agents/reviewer.md', 'x')])), ['build-a', 'new-case']);
});

test('a hub line reaches the core cases and its entry cases, and a line of no entry every case', () => {
  assert.deepEqual(Object.keys(reached([plus('plugin/references/start.md', '- Secrets: new rule')])), ['b', 'build-a', 'new-case', 'setup-a']);
  assert.deepEqual(Object.keys(reached([plus('plugin/references/start.md', '- Run status')])), ['build-a', 'new-case', 'setup-a']);
  assert.equal(Object.keys(reached([plus('plugin/references/start.md', '- A new bullet')])).length, CASES.length);
});

test('any hub-map file reaches its core readers and its entry cases, and a line of no entry every reader', () => {
  const hubs: HubMap = { ...HUBS, 'references/review.md': [{ bullet: 'Lenses', lines: ['- Lenses'], cases: ['uat-live-write'] }] };
  const run = (text: string): string[] => Object.keys(Object.fromEntries(reach({ changes: [plus('plugin/references/review.md', text)], cases: CASES, map: MAP, hubs, sampleText: SAMPLE }))).sort();
  assert.deepEqual(run('- Lenses: a new one'), ['build-a', 'new-case', 'uat-live-write']);
  assert.deepEqual(run('- In `plan`, an unmapped line'), ['build-a', 'build-workspace', 'new-case', 'plan-a']);
});

test('a CLI template reaches the cases that ran its new kind, a version bump nothing, other manifest lines the core', () => {
  assert.deepEqual(Object.keys(reached([plus('plugin/templates/initiative-plan.md', 'x')])), ['new-case', 'plan-a']);
  assert.deepEqual(reached([plus('plugin/.claude-plugin/plugin.json', '  "version": "0.7.0",')]), { 'new-case': ['no recorded run'] });
  assert.deepEqual(Object.keys(reached([plus('plugin/.claude-plugin/plugin.json', '  "description": "x",')])), ['build-a', 'new-case', 'setup-a']);
  assert.deepEqual(reached([plus('plugin/skills/build/agents/openai.yaml', 'x'), plus('plugin/bin/specstral', 'x')]), { 'new-case': ['no recorded run'] });
});

test('a CLI command file reaches the cases that ran its verb; status, check, the session hooks, the plugin hooks, and a module the core', () => {
  assert.deepEqual(Object.keys(reached([plus('src/commands/quote.ts', 'x')])), ['build-a', 'new-case']);
  assert.deepEqual(Object.keys(reached([plus('src/commands/new.ts', 'x')])), ['build-workspace', 'new-case', 'plan-a']);
  for (const path of ['src/commands/status.ts', 'src/hooks/stop.ts', 'src/hooks/guard.ts', 'src/hooks/secrets.ts', 'plugin/hooks/hooks.json', 'src/project.ts']) assert.deepEqual(Object.keys(reached([plus(path, 'x')])), ['build-a', 'new-case', 'setup-a'], path);
  assert.deepEqual(reached([plus('src/hooks/commit-msg.ts', 'x')]), { 'new-case': ['no recorded run'] });
});

test('case files, fixture lines and folders, and the eval tools reach their cases', () => {
  assert.deepEqual(Object.keys(reached([plus('evals/plan-a/scaffold.sh', 'x')])), ['plan-a']);
  assert.deepEqual(reached([plus('evals/plan-a/case.yaml', 'tags: [smoke, full, core]')]), {});
  assert.deepEqual(reached([plus('evals/reach-map.json', 'x')]), {});
  assert.deepEqual(Object.keys(reached([{ path: 'evals/_fixture/sample.sh', lines: [{ sign: '+', text: 'x', line: 27 }] }])), ['build-a']);
  assert.deepEqual(Object.keys(reached([{ path: 'evals/_fixture/sample.sh', lines: [{ sign: '-', text: 'x', line: 10 }] }])), ['build-a', 'build-workspace', 'plan-a', 'setup-a', 'uat-live-write']);
  assert.deepEqual(Object.keys(reached([plus('evals/_fixture/uat/src/a.ts', 'x')])), ['build-a', 'plan-a', 'uat-live-write']);
  assert.deepEqual(Object.keys(reached([plus('evals/_fixture/workspace/a', 'x')])), ['uat-live-write']);
  assert.deepEqual(Object.keys(reached([plus('scripts/eval-tools/user/server.ts', 'x')])), ['build-a', 'build-workspace', 'new-case', 'setup-a', 'uat-live-write']);
  assert.deepEqual(Object.keys(reached([plus('scripts/eval-tools/bin/pubhost', 'x')])), ['uat-live-write']);
  const gh = (path: string): string[] => [...reach({ changes: [plus(path, 'x')], cases: [...CASES, info('review-pr', 'review', { gh: true })], map: MAP, hubs: HUBS, sampleText: SAMPLE }).keys()].sort();
  assert.deepEqual(gh('scripts/eval-tools/bin/gh'), ['review-pr']);
  assert.deepEqual(gh('scripts/eval-tools/gh/cli.ts'), ['review-pr']);
  assert.deepEqual(Object.keys(reached([plus('scripts/eval-tools-noask/bin/git', 'x')])), ['plan-a']);
});

test('the eval specstral tool reaches only the cases whose files name its state file', () => {
  const read = (name: string): CaseInfo => caseInfo(name, readFileSync(join(ROOT, 'evals', name, 'case.yaml'), 'utf8'), readFileSync(join(ROOT, 'evals', name, 'scaffold.sh'), 'utf8'));
  const cases = [...CASES, read('review-result-fallback'), read('review-result-resume')];
  const out = reach({ changes: [plus('scripts/eval-tools/bin/specstral', 'x')], cases, map: MAP, hubs: HUBS, sampleText: SAMPLE });
  assert.deepEqual([...out.keys()], ['review-result-fallback']);
});

test('the reach plan runs the longest recorded case first, a case with no recorded run before all', () => {
  const map = mapOf({ a: { secs: 5, cost: 2 }, b: { secs: 50, cost: 4 } });
  const plan = reachPlan(new Map([['a', ['x']], ['b', ['y']], ['c', ['z']]]), map);
  assert.deepEqual(plan.map((p) => [p.name, p.cost]), [['c', undefined], ['b', 4], ['a', 2]]);
});

test('a result folder adds each run with a kept trace and a tool call to the map', () => {
  const out = tempDir('specstral-reach-out-');
  mkdirSync(join(out, 'case-a'));
  const trace = join(out, 'trace.jsonl');
  writeFileSync(trace, toolUse('Read', { file_path: '/r/plugin/references/start.md' }));
  const empty = join(out, 'empty.jsonl');
  writeFileSync(empty, '');
  writeFileSync(join(out, 'case-a', 'aggregate-result.json'), JSON.stringify({
    costUsd: 3, startedAt: '2026-02-01', cases: [{ name: 'case-a', aggregates: { score: 1 }, arms: { with: [
      { score: 1, costUsd: 1.5, durationSeconds: 60, startedAt: '2026-02-01T10:00', tracePath: trace },
      { score: 0, costUsd: 0, durationSeconds: 4, startedAt: '2026-02-01T10:01', tracePath: empty },
      { score: 1, tracePath: join(out, 'missing.jsonl') },
    ] } }],
  }));
  const map: ReachMap = { cases: {} };
  assert.equal(mapRuns(map, out, FILES), 1);
  assert.deepEqual(map.cases['case-a'], [{ run: `${out.split('/').pop()}/case-a#1`, at: '2026-02-01T10:00', cost: 1.5, secs: 60, files: ['references/start.md'], agents: [], verbs: [] }]);
});

test('the eval-case check fails on a hub map line with no entry and on a command with no core case', () => {
  const dir = tempDir('specstral-reach-evals-');
  for (const name of ['build-lean', 'plan-design']) {
    mkdirSync(join(dir, name));
    writeFileSync(join(dir, name, 'case.yaml'), readFileSync(join(ROOT, 'evals', name, 'case.yaml'), 'utf8'));
  }
  writeFileSync(join(dir, 'reach-hubs.json'), JSON.stringify({ 'references/start.md': [{ bullet: 'x', lines: ['# Start routine'], cases: ['nope'] }] }));
  const r = spawnSync(process.execPath, [join(ROOT, 'scripts/check-evals.ts'), dir], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no entry for the line "Every Specstral command/);
  assert.match(r.stderr, /names no case nope/);
  assert.match(r.stderr, /no core case for plan/);
  assert.doesNotMatch(r.stderr, /no core case for build/);
});
