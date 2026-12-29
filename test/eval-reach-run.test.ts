import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { CaseInfo, Change, ReachInput, RecordedRun } from '../scripts/eval-reach.ts';
import { reachRun } from '../scripts/eval-suite.ts';

// The lines of a reach run (.specstral/architecture/eval-reach.md ## Files and driver): each listed case with the
// rules that reached it, and a skipped heavy case with no recorded cost named as such.

const info = (name: string, command: string, o: Partial<CaseInfo> = {}): CaseInfo => ({ name, command, tags: [], states: [], fixtureDirs: [], plugins: ['../../plugin', '../../scripts/eval-tools'], pubhost: false, gh: false, resultRefuse: false, ...o });
const recorded = (name: string, cost: number, r: Partial<RecordedRun> = {}): RecordedRun[] => [{ run: `r/${name}#1`, at: '2026-01-01', cost, secs: 10, files: ['references/start.md'], agents: [], verbs: [], ...r }];
const plus = (path: string, text: string): Change => ({ path, lines: [{ sign: '+', text, line: 1 }] });
const INPUT: Omit<ReachInput, 'changes'> = {
  cases: [info('build-light', 'build'), info('build-strict', 'build', { tags: ['heavy'], fixtureDirs: ['strict'] }), info('review-new', 'review', { tags: ['heavy'] })],
  map: { cases: { 'build-light': recorded('build-light', 2), 'build-strict': recorded('build-strict', 9) } },
  hubs: { 'references/start.md': [{ bullet: 'Run status', lines: ['- Run status'], cases: ['build-strict'] }] },
  sampleText: '',
};
const lines = (changes: Change[]): string[] => reachRun({ ...INPUT, changes }, { base: 'v1.0.0', tag: 'smoke', runs: 1, core: false }).lines;
const lineOf = (ls: string[], name: string): string => ls.find((l) => l.startsWith(`${name} `)) ?? '';

test('a reach run lists a heavy case with each narrow rule that reached it, and not with the broad rule that skips it', () => {
  const ls = lines([plus('plugin/skills/build/SKILL.md', 'x'), plus('evals/build-strict/scaffold.sh', 'x'), plus('evals/_fixture/strict/a.ts', 'x'), plus('plugin/references/start.md', '- Run status: more')]);
  const line = lineOf(ls, 'build-strict');
  assert.match(line, /\$9\.00/);
  for (const rule of ['its own files', '_fixture/strict', 'references/start.md: Run status']) assert.ok(line.includes(rule), `${rule} is not in "${line}"`);
  assert.ok(!line.includes('skills/build/SKILL.md'), line);
  assert.ok(lineOf(ls, 'build-light').includes('skills/build/SKILL.md'));
});

test('the skipped heavy line names the count of skipped cases with no recorded cost', () => {
  // The eval tools are a broad rule, and no product file changed, so the case with no recorded run is skipped too.
  const skipped = lines([plus('scripts/eval-tools/user/server.ts', 'x')]).find((l) => l.startsWith('skipped heavy')) ?? '';
  assert.match(skipped, /^skipped heavy: 2 cases, recorded cost \$9\.00 for 1 run\(s\), 1 with no recorded cost: build-strict, review-new$/);
});
