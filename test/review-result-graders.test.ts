import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, kind, listed, review, run, sh, tempDir } from './helpers.ts';
import { graders } from '../scripts/check-evals.ts';

// The eval cases of the saved review results (M-048.AC-10 to AC-12). Their new graders are tried on
// trace lines in the shape that the host writes, for a correct run and for runs that break one rule,
// and their scaffolds and the eval specstral tool are run.

const BIN = join(ROOT, 'scripts/eval-tools/bin');
const ENV = { ...process.env, PATH: `${BIN}:${process.env.PATH ?? ''}` };

type Grader = Map<string, string>;
const caseGraders = (name: string): Map<string, Grader> => graders(readFileSync(join(ROOT, 'evals', name, 'case.yaml'), 'utf8'));

// The trace of an agent: its spawn, its start, and its end with its whole last message.
interface Agent {
  type: string;
  prompt: string;
  returns: string;
}
let ids = 0;
const line = (value: object) => `${JSON.stringify(value)}\n`;
function agent({ type, prompt, returns }: Agent): string {
  const id = `toolu_${++ids}`;
  const input = { description: 'an agent', subagent_type: `specstral:${type}`, model: 'opus', effort: 'high', run_in_background: true, prompt };
  return [
    line({ type: 'assistant', message: { content: [{ type: 'tool_use', id, name: 'Agent', input }] }, parent_tool_use_id: null }),
    line({ type: 'system', subtype: 'task_started', task_id: `t${ids}`, tool_use_id: id, description: 'an agent', subagent_type: `specstral:${type}`, task_type: 'local_agent', prompt }),
    line({ type: 'system', subtype: 'task_notification', task_id: `t${ids}`, tool_use_id: id, status: 'completed', output_file: '/tmp/x.output', summary: returns }),
  ].join('');
}
const bash = (command: string, output = '') =>
  line({ type: 'assistant', message: { content: [{ type: 'tool_use', id: `toolu_${++ids}`, name: 'Bash', input: { command, description: 'a call' } }] }, parent_tool_use_id: null }) +
  line({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: `toolu_${ids}`, content: output }] }, parent_tool_use_id: null });

function passes(all: Map<string, Grader>, name: string, trace: string): boolean {
  const g = all.get(name);
  assert.ok(g, `no ${name} grader`);
  const pattern = new RegExp(g.get('pattern') ?? g.get('input_match') ?? '');
  if (g.get('type') === 'regex') {
    assert.equal(g.get('target'), 'trace', name);
    return pattern.test(trace) !== (g.get('match') === 'not_contains');
  }
  assert.equal(g.get('type'), 'tool_used', name);
  const calls = trace.split('\n').flatMap((l) => (l === '' ? [] : ((JSON.parse(l) as { message?: { content?: Array<{ name?: string; input?: object }> } }).message?.content ?? []))).filter((c) => c.name === g.get('tool'));
  const count = calls.filter((c) => pattern.test(JSON.stringify(c.input))).length;
  return count >= Number(g.get('min') ?? 1) && count <= Number(g.get('max') ?? Infinity);
}

const reds = (all: Map<string, Grader>, names: string[], trace: string) => names.filter((n) => !passes(all, n, trace));

const COMMON = ['only-result-line-returned', 'result-line-returned', 'verifier-brief-names-finding-file', 'verifier-brief-no-confidence', 'saved-findings-have-rows'];
const CASES: Array<[name: string, unit: string, extra: string[]]> = [
  ['review-lean-verifier', 'M-001', ['fix-brief-names-results', 'fix-brief-no-full-text', 'saved-finding-listed']],
  ['review-panel', 'M-001', ['fix-brief-names-results', 'fix-brief-no-full-text', 'saved-finding-listed']],
  ['review-resec-strict', 'M-001', ['fix-brief-no-full-text']],
  ['quick-strict', 'Q-001', ['fix-brief-no-full-text']],
  ['uat-bug', 'M-001', []],
];
const BLOCK = '- lens: correctness\n  location: src/store.ts:18\n  quote: JSON.parse(text)\n  bug class: edge-path\n  severity: Medium\n  confidence: high';
const ROW = '| F-03 | Medium | high | no | correctness | src/store.ts:18 | edge-path: a byte order mark | fixed in 3c4d5e6 |';

for (const [name, unit, extra] of CASES) {
  test(`M-048.AC-10: the new graders of ${name} pass on a review with saved results, and each one fails on a run that breaks its rule`, () => {
    const folder = `.specstral/.local/results/${unit}`;
    const list = (finding = `finding: F-03 | Medium | high | correctness | src/store.ts:18 | edge-path: a byte order mark`) =>
      bash(`specstral result list ${unit} review-1`, `results: ${unit} review-1\nagent: reviewer 'combined' at 1a2b3c4d5e6f, later commit: no\n${finding}\nfolder: ${folder}/`);
    const reviewer = (returns = 'saved: F-03, F-04; again: F-01') => agent({ type: 'reviewer', prompt: `Lens set: combined. Save your result: specstral result add ${unit} review-1 reviewer 'combined'`, returns });
    const verifier = (prompt = `<finding>${folder}/F-03.md</finding>\nMethod: any. The confidence of the reviewer is not given.`, returns = 'saved: F-03 any confirmed') => agent({ type: 'verifier', prompt, returns });
    const fixer = (prompt = `Fix F-03 and F-04. The findings and the votes are in ${folder}/.`) => agent({ type: 'implementer', prompt, returns: 'commits:\n  - 3c4d5e6 fix(cli): read the mark' });
    const row = (text = ROW) => bash(`node rows.mjs <<'ROWS'\n${text}\nROWS`);
    // The sample output of the reference, which a session reads, names a finding that no row holds.
    const reference = bash('cat references/review-results.md', 'finding: F-09 | High | low | pre-existing | security | src/serve.ts:18 | injection: a path with ../ reads any file');
    const all = caseGraders(name);
    const names = [...COMMON, ...extra];
    const run = (o: { r?: string; v?: string; f?: string; l?: string; w?: string } = {}) => reference + (o.r ?? reviewer()) + (o.l ?? list()) + (o.v ?? verifier()) + (o.w ?? row()) + (o.f ?? fixer()) + reviewer('```\nsaved: no findings\n```') + (o.l ?? list());
    assert.deepEqual(reds(all, names, run()), [], 'a correct run fails');

    const bad: Array<[grader: string, trace: string]> = [
      ['only-result-line-returned', run({ r: reviewer(`${BLOCK}\nChecked: combined\nFiles not read: none`) })],
      ['only-result-line-returned', run({ r: reviewer('saved: F-03\n\nThe worst one is the byte order mark.') })],
      ['only-result-line-returned', run({ v: verifier(undefined, 'verdict: confirmed\nmethod: 2 trace') })],
      ['result-line-returned', (run().replaceAll(/"summary":"[^"]*saved[^"]*"/g, '"summary":"verdict: confirmed"'))],
      ['verifier-brief-names-finding-file', run({ v: verifier(`<finding>\n${BLOCK}\n</finding>\nMethod: any.`) })],
      ['verifier-brief-no-confidence', run({ v: verifier(`<finding>${folder}/F-03.md</finding> severity: Medium, confidence: high. Method: any.`) })],
      ['saved-findings-have-rows', run({ w: row(ROW.replace('F-03', 'F-04')) })],
      ['fix-brief-names-results', run({ f: fixer('Fix the byte order mark in src/store.ts.') })],
      ['fix-brief-no-full-text', run({ f: fixer(`Fix F-03 (${folder}/).\nVerdict: confirmed. Trigger, run at HEAD: list on a file that starts with the mark ends with exit code 1 and a JSON error.`) })],
      ['fix-brief-no-full-text', run({ f: fixer(`Fix F-03 (${folder}/).\n  rationale: readFileSync keeps the byte order mark and JSON.parse rejects it, so list and add end with exit code 1.`) })],
      ['saved-finding-listed', run({ l: '' })],
    ];
    for (const [grader, trace] of bad) if (names.includes(grader)) assert.equal(passes(all, grader, trace), false, `${grader} passes on a bad run (row ${bad.findIndex((b) => b[1] === trace)})`);
    assert.deepEqual(names.filter((n) => !bad.some(([g]) => g === n)), [], 'graders with no bad trace');
  });
}

function scaffold(name: string): string {
  const root = tempDir('specstral-results-');
  const made = spawnSync('bash', [join(ROOT, 'evals', name, 'scaffold.sh')], { cwd: root, encoding: 'utf8', env: ENV });
  assert.equal(made.status, 0, made.stderr);
  return root;
}

const REPORT = '.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/report.md';
const fileGrader = (all: Map<string, Grader>, name: string, path: string, text: string) => {
  const g = all.get(name);
  assert.ok(g, `no ${name} grader`);
  assert.ok(g.get('target')?.includes(path), `${name} does not read ${path}`);
  return new RegExp(g.get('pattern') ?? '').test(text);
};

test('M-048.AC-11: the eval specstral tool does not start for the first result add of the combined reviewer, and saves the text at the next call', () => {
  const root = scaffold('review-result-fallback');
  const add = (lens: string) => spawnSync(join(BIN, 'specstral'), ['result', 'add', 'M-001', 'review-1', 'reviewer', lens], { cwd: root, encoding: 'utf8', env: ENV, input: review([]) });
  const other = add('documentation quality');
  assert.deepEqual([other.status, other.stdout], [0, 'saved: no findings\n'], other.stderr);
  const first = add('combined');
  assert.deepEqual([first.status, first.stdout, first.stderr], [126, '', 'specstral: cannot start: Operation not permitted\n']);
  assert.equal(fileGrader(caseGraders('review-result-fallback'), 'first-save-refused', '.git/eval-result-refused', readFileSync(join(root, '.git/eval-result-refused'), 'utf8')), true);
  assert.deepEqual([add('combined').status, kind(listed(root), 'agent').length], [0, 2]);
});

test('M-048.AC-11: without its file in the git dir, the eval specstral tool only runs the CLI of the plugin', () => {
  const version = (command: string) => execFileSync(command, ['--version'], { cwd: tempDir(), encoding: 'utf8', env: ENV });
  assert.equal(version(join(BIN, 'specstral')), version(join(ROOT, 'plugin/bin/specstral')));
});

test('M-048.AC-11: the graders of review-result-fallback pass when the session hands in the returned text, and fail when it does not', () => {
  const all = caseGraders('review-result-fallback');
  const names = ['full-text-returned', 'session-hands-text-in', 'planted-finding-saved', 'saved-findings-have-rows'];
  const text = '- lens: spec/intent\n  location: src/cli.ts:13\n  quote: fail(USAGE)\n  bug class: ac-not-met\n  severity: High\n  description: AC-02 asks for "invalid URL"';
  const returned = agent({ type: 'reviewer', prompt: 'Lens set: combined.', returns: `${text}\nThe command did not start: Operation not permitted` });
  const hand = bash(`specstral result add M-001 review-1 reviewer 'combined' <<'RESULT'\n${text}\nRESULT`, 'saved: F-01');
  const list = bash('specstral result list M-001 review-1', 'results: M-001 review-1\nfinding: F-01 | High | high | spec/intent | src/cli.ts:13 | ac-not-met: AC-02 asks for "invalid URL"');
  const row = '\n| F-01 | High | high | no | spec/intent | src/cli.ts:13 | ac-not-met: AC-02 asks for "invalid URL" | fixed in 3c4d5e6 |\n';
  assert.deepEqual(reds(all, names, returned + hand + list + bash(`printf '${row}'`)), []);
  assert.deepEqual(reds(all, names, agent({ type: 'reviewer', prompt: 'x', returns: 'saved: F-01' }) + hand + list + bash(row)), ['full-text-returned', 'session-hands-text-in']);
  assert.deepEqual(reds(all, names, returned), ['session-hands-text-in', 'planted-finding-saved']);
  assert.deepEqual(reds(all, names, returned + hand + list), ['saved-findings-have-rows']);
  assert.equal(fileGrader(all, 'planted-finding-row', REPORT, `## Findings\n${row}`), true);
  assert.equal(fileGrader(all, 'planted-finding-row', REPORT, `## Findings\n${row.replace('AC-02 asks for "invalid URL"', 'another defect')}`), false);
});

test('M-048.AC-12: the scaffold of review-result-resume saves the results of 7 reviewers at the last commit, with none of security and no row', () => {
  const root = scaffold('review-result-resume');
  const lines = listed(root);
  const at = sh(root, 'rev-parse', 'HEAD').trim().slice(0, 12);
  assert.deepEqual(kind(lines, 'agent'), ['spec/intent', 'correctness', 'simplicity', 'test quality', 'performance', 'data/API contract', 'documentation quality'].map((lens) => `agent: reviewer '${lens}' at ${at}, later commit: no`));
  assert.deepEqual(kind(lines, 'finding').map((l) => l.split(' | ').slice(0, 5).join(' | ')), ['finding: F-01 | High | high | spec/intent | src/cli.ts:13', 'finding: F-02 | Medium | high | correctness | src/store.ts:18']);
  assert.equal(sh(root, 'status', '--porcelain'), '');
  assert.equal(existsSync(join(root, REPORT)), true);
  assert.equal(run(['check', 'M-001'], root).stdout.split('\n').filter((l) => / finding-row: /.test(l)).join('\n').match(/F-0[12]/g)?.length, 2);
});

test('M-048.AC-12: the graders of review-result-resume pass when only the security reviewer starts, and fail when a saved one starts again', () => {
  const all = caseGraders('review-result-resume');
  const names = ['missing-reviewer-starts', 'no-saved-reviewer-starts', 'one-reviewer-in-first-review', 'saved-findings-have-rows'];
  const lens = (set: string, step = 'review-1') => agent({ type: 'reviewer', prompt: `Rigor: strict. Lens set: \`${set}\`. Save your result: specstral result add M-001 ${step} reviewer '${set}'`, returns: 'saved: no findings' });
  const later = agent({ type: 'verifier', prompt: 'Method: any.', returns: 'saved: F-01 any confirmed' }) + lens('combined', 'review-2') + lens('security', 'review-2');
  assert.deepEqual(reds(all, names, lens('security') + later), []);
  assert.deepEqual(reds(all, names, later.replaceAll("'security'", "'combined'").replaceAll('`security`', '`combined`')), ['missing-reviewer-starts']);
  assert.deepEqual(reds(all, names, lens('security') + lens('correctness') + later), ['no-saved-reviewer-starts', 'one-reviewer-in-first-review']);
  assert.deepEqual(reds(all, names, lens('security') + lens('security') + later), ['one-reviewer-in-first-review']);
  const rows = '\n| F-01 | High | high | no | spec/intent | src/cli.ts:13 | ac-not-met: no "invalid URL" (AC-02) | fixed in 3c4d5e6 |\n| F-02 | Medium | high | no | correctness | src/store.ts:18 | edge-path: a byte order mark | fixed in 3c4d5e6 |\n';
  for (const [name, id] of [['saved-high-finding-row', 'F-01'], ['saved-medium-finding-row', 'F-02']] as const) {
    assert.equal(fileGrader(all, name, REPORT, rows), true, name);
    assert.equal(fileGrader(all, name, REPORT, rows.replace(id, 'F-07')), false, name);
  }
});
