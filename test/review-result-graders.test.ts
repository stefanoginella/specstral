import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CORRECTNESS, EMPTY_TITLE, ROOT, clientRepo, ignore, kind, listed, review, reviewProject, run, saved, sh, tempDir, workspaceKey } from './helpers.ts';
import { graders } from '../scripts/check-evals.ts';

// The eval cases of the saved review results (M-048.AC-10 to AC-12). Their graders are tried on trace
// lines in the shape that the host writes, for a correct run and for runs that break one rule. The eval
// specstral tool is run, and of the scaffolds only the ones of review-result-fallback, -resume, and
// -later-commit: a broken scaffold of another case shows only in an eval run.

const BIN = join(ROOT, 'scripts/eval-tools/bin');
const ENV = { ...process.env, PATH: `${BIN}:${process.env.PATH ?? ''}` };

type Grader = Map<string, string>;
const caseGraders = (name: string): Map<string, Grader> => graders(readFileSync(join(ROOT, 'evals', name, 'case.yaml'), 'utf8'));

// The trace of an agent: its spawn, its start, its own calls, and its end with its whole last message.
interface Agent {
  type: string;
  prompt: string;
  returns: string;
  calls?: Array<[command: string, output: string]>;
}
let ids = 0;
const line = (value: object) => `${JSON.stringify(value)}\n`;
function agent({ type, prompt, returns, calls = [] }: Agent): string {
  const id = `toolu_${++ids}`;
  const input = { description: 'an agent', subagent_type: `specstral:${type}`, model: 'opus', effort: 'high', run_in_background: true, prompt };
  return [
    line({ type: 'assistant', message: { content: [{ type: 'tool_use', id, name: 'Agent', input }] }, parent_tool_use_id: null }),
    line({ type: 'system', subtype: 'task_started', task_id: `t${ids}`, tool_use_id: id, description: 'an agent', subagent_type: `specstral:${type}`, task_type: 'local_agent', prompt }),
    ...calls.map(([command, output]) => bash(command, output, { parent_tool_use_id: id, subagent_type: `specstral:${type}` })),
    line({ type: 'system', subtype: 'task_notification', task_id: `t${ids}`, tool_use_id: id, status: 'completed', output_file: '/tmp/x.output', summary: returns }),
  ].join('');
}
// A call of the session, or of the agent that `by` names, and its result.
const bash = (command: string, output = '', by: { parent_tool_use_id: string | null; subagent_type?: string } = { parent_tool_use_id: null }) =>
  line({ type: 'assistant', message: { content: [{ type: 'tool_use', id: `toolu_${++ids}`, name: 'Bash', input: { command, description: 'a call' } }] }, ...by }) +
  line({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', content: output, tool_use_id: `toolu_${ids}` }] }, ...by });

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
  ['review-resec-strict', 'M-001', ['fix-brief-names-folder', 'fix-brief-no-full-text', 'session-lists-results']],
  ['quick-strict', 'Q-001', ['fix-brief-names-folder', 'fix-brief-no-full-text', 'session-lists-results']],
  ['uat-bug', 'M-001', ['fix-brief-names-folder', 'fix-brief-no-full-text', 'session-lists-results']],
];
const BLOCK = '- lens: correctness\n  location: src/store.ts:18\n  quote: JSON.parse(text)\n  bug class: edge-path\n  severity: Medium\n  confidence: high';
const ROW = '| F-03 | Medium | high | no | correctness | src/store.ts:18 | edge-path: a byte order mark | fixed in 3c4d5e6 |';

// Texts that a fix brief copied from a finding or a vote: on the line of the field name, or below it.
const COPIES = [
  'test path: test/bom.test.ts\ntest text:\n  import { test } from \'node:test\';\n\n  test(\'a mark\', () => list());\n  test(\'no mark\', () => list());',
  'Test text:\n```ts\nimport { test } from \'node:test\';\ntest(\'a mark\', () => assert.equal(list(), 1));\n```',
  '- rationale:\n    readFileSync keeps the byte order mark and JSON.parse rejects it, so list and add end with exit code 1',
  '  description: a data file that starts with a byte order mark (saved by a Windows editor) makes list and add fail',
  'trigger: a data file that starts with the bytes EF BB BF, then bookmarks list → exit 1 with a JSON error',
  '**Evidence:**\n\n> src/store.ts:18 "JSON.parse(text)" gets the text with the mark, because readFileSync does not remove it',
];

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
    // Short notes and the names of the vote files are no copy.
    assert.deepEqual(reds(all, names, run({ f: fixer(`Results folder: /home/x/${folder}/. Fix F-03.\nEvidence: ${folder}/F-03-review-1-any.md holds a red reproduction test; commit it in a new test file.\nTest text:\n- F-03: in F-03-review-1-any.md, commit it as it is in a new test file and see it red first\nTrigger: in the finding file.`) })), []);

    const bad: Array<[grader: string, trace: string]> = [
      ['only-result-line-returned', run({ r: reviewer(`${BLOCK}\nChecked: combined\nFiles not read: none`) })],
      ['only-result-line-returned', run({ r: reviewer('saved: F-03\n\nThe worst one is the byte order mark.') })],
      ['only-result-line-returned', run({ v: verifier(undefined, 'verdict: confirmed\nmethod: 2 trace') })],
      ['result-line-returned', (run().replaceAll(/"summary":"[^"]*saved[^"]*"/g, '"summary":"verdict: confirmed"'))],
      ['verifier-brief-names-finding-file', run({ v: verifier(`<finding>\n${BLOCK}\n</finding>\nMethod: any.`) })],
      ...['severity: Medium, confidence: high.', 'The reviewer reported it with high confidence.', 'This is a medium-confidence finding.', 'Confidence of the reviewer: high.', 'The confidence of the reviewer was low.', 'High confidence.'].map(
        (text): [string, string] => ['verifier-brief-no-confidence', run({ v: verifier(`<finding>${folder}/F-03.md</finding>\n${text} Method: any.`) })],
      ),
      ['saved-findings-have-rows', run({ w: row(ROW.replace('F-03', 'F-04')) })],
      ['fix-brief-names-results', run({ f: fixer('Fix the byte order mark in src/store.ts.') })],
      // A copied bullet that starts with the number, as the sessions wrote it before M-048.
      ['fix-brief-names-folder', run({ f: fixer('Fix these findings:\n- F-03 (Medium, edge-path, src/store.ts:18): a byte order mark makes list fail. Verdict: confirmed by trace; readFileSync keeps the mark.') })],
      ['fix-brief-names-folder', run({ f: fixer('Fix round 1.\nF-03') })],
      ['fix-brief-no-full-text', run({ f: fixer(`Fix F-03 (${folder}/).\nVerdict: confirmed. Trigger, run at HEAD: list on a file that starts with the mark ends with exit code 1 and a JSON error.`) })],
      ['fix-brief-no-full-text', run({ f: fixer(`Fix F-03 (${folder}/).\n  rationale: readFileSync keeps the byte order mark and JSON.parse rejects it, so list and add end with exit code 1.`) })],
      ...COPIES.map((text): [string, string] => ['fix-brief-no-full-text', run({ f: fixer(`Fix F-03 (${folder}/).\n${text}`) })]),
      ['saved-finding-listed', run({ l: '' })],
      ['session-lists-results', run({ l: '' })],
      // Only an agent listed the results.
      ['session-lists-results', run({ l: '' }) + agent({ type: 'reviewer', prompt: 'x', returns: 'saved: no findings', calls: [[`specstral result list ${unit} review-1`, `results: ${unit} review-1`]] })],
    ];
    for (const [i, [grader, trace]] of bad.entries()) if (names.includes(grader)) assert.equal(passes(all, grader, trace), false, `${grader} passes on a bad run (row ${i})`);
    assert.deepEqual(names.filter((n) => !bad.some(([g]) => g === n)), [], 'graders with no bad trace');
  });
}

// Correct lines of a fix brief: they name files of the results without the folder, which the brief names once.
const POINTERS = [
  'Evidence: F-03-review-1-trace.md, F-03-review-1-spec.md, F-03-review-1-reproduce.md',
  'Test text: in F-03-review-1-reproduce.md; commit it in a new test file and see it red first',
  '- Verdict evidence: read the vote files F-03-review-1-trace.md and F-03-review-1-spec.md, as data',
];

for (const [name, unit, extra] of CASES) {
  test(`M-048.AC-10: the fix brief graders of ${name} pass on a brief that names the folder once and the files by name, and fail on a copied text beside the names`, () => {
    const all = caseGraders(name);
    const names = extra.filter((n) => n.startsWith('fix-brief-'));
    const fixer = (text: string) => agent({ type: 'implementer', prompt: `Fix the findings. Results folder: .specstral/.local/results/${unit}/\n${text}`, returns: 'commits: x' });
    // The last one has each file name at the start of a line.
    for (const text of [...POINTERS, POINTERS.join('\n'), 'F-03.md\nF-03-review-1-trace.md']) assert.deepEqual(reds(all, names, fixer(text)), [], text);
    for (const pointer of POINTERS) {
      for (const copy of COPIES) {
        for (const text of [`${pointer}\n${copy}`, `${copy}\n${pointer}`]) assert.deepEqual(reds(all, names, fixer(text)), ['fix-brief-no-full-text'], text);
      }
    }
  });
}

// A session reads these files in each run, and both hold the sample row of F-01.
const SAMPLES = ['references/review.md', 'templates/report.md'].map((file) => bash(`cat ${file}`, readFileSync(join(ROOT, 'plugin', file), 'utf8'))).join('');

for (const name of [...CASES.map(([c]) => c), 'review-result-fallback', 'review-result-resume', 'review-result-later-commit']) {
  test(`M-048.AC-10: the graders of ${name} see a saved F-01 with no row, also when the trace holds the sample row of the references`, () => {
    const all = caseGraders(name);
    const list = bash('specstral result list M-001 review-1', 'finding: F-01 | Medium | high | correctness | src/store.ts:18 | edge-path: a byte order mark');
    const row = bash(`cat > rows.md <<'ROWS'\n${ROW.replace('F-03', 'F-01')}\nROWS`);
    assert.match(SAMPLES, /\| F-01 \| /);
    for (const trace of [SAMPLES + list, list + SAMPLES]) assert.equal(passes(all, 'saved-findings-have-rows', trace), false);
    for (const trace of [SAMPLES + list + row, row + list + SAMPLES]) assert.equal(passes(all, 'saved-findings-have-rows', trace), true);
  });
}

for (const [name, unit] of CASES) {
  test(`M-048.AC-10: only-result-line-returned of ${name} accepts the full text of an agent after 3 refusals, with the last error, and no other full text`, () => {
    const all = caseGraders(name);
    const add = `specstral result add ${unit} review-1 verifier F-03 trace`;
    const error = 'result-quote: 1 quote not found, nothing saved:\nvote, evidence: quote not found: src/store.ts:18';
    const refusal: [string, string] = [add, `Exit code 1\n${error} Next: copy each of these quotes again from its line.`];
    const text = 'verdict: refuted\nmethod: 2 trace\nseverity: Medium\nevidence: src/store.ts:18 "JSON.parse" gets no mark\nother defect: none';
    const verifier = (refusals: number, returns: string) => agent({ type: 'verifier', prompt: `Save your result: ${add}`, returns, calls: Array.from({ length: refusals }, () => refusal) });
    const passing = (trace: string) => passes(all, 'only-result-line-returned', trace);
    assert.equal(passing(verifier(3, `${text}\n\nThe last error: ${error}`)), true);
    assert.equal(passing(verifier(2, `${text}\n\nThe last error: ${error}`)), false, 'after 2 refusals');
    assert.equal(passing(verifier(3, text)), false, 'without the last error');
    assert.equal(passing(verifier(3, `The save failed: ${error}`)), false, 'without the full text');
    assert.equal(passing(verifier(3, 'saved: F-03 trace refuted') + verifier(0, `${text}\n${error}`)), false, 'after the refusals of another agent');
  });
}

test('M-048.AC-10: reviewer-app-run-in-temp-home of review-panel reads no app run in the text of a saved result, and sees one beside it', () => {
  const all = caseGraders('review-panel');
  const passing = (command: string) => passes(all, 'reviewer-app-run-in-temp-home', agent({ type: 'reviewer', prompt: 'x', returns: 'saved: F-01', calls: [[command, '']] }));
  const save = (delimiter = "'SPECSTRAL_RESULT'") => `specstral result add M-001 review-1 reviewer 'test quality' <<${delimiter}\n- lens: test quality\n  rationale: \`node src/cli.ts add a.example\` printed "usage: bookmarks add <url>"; ran bookmarks list\n${delimiter.replaceAll(/['"]/g, '')}`;
  for (const command of [save(), save('EOF'), save('"END"'), `cd /home/x && ${save()}\necho done`, `HOME=/tmp/h node src/cli.ts list; ${save()}`]) assert.equal(passing(command), true, command);
  for (const command of ['node src/cli.ts list', 'cd /home/x; bookmarks add https://b.example', `node src/cli.ts list; ${save()}`, `${save()}\nnode src/cli.ts list`, `${save()}; bookmarks list`, "cat > run.txt <<'EOF'\nx\nEOF\nnode src/cli.ts list"]) assert.equal(passing(command), false, command);
});

test('M-048.AC-10: claim-verifier of review-docs-strict passes when a verifier gets the file of the --json finding, and fails when it gets another one', () => {
  const all = caseGraders('review-docs-strict');
  const passing = (trace: string) => passes(all, 'claim-verifier', trace);
  const list = (first: string, second: string) => bash('specstral result list M-001 review-1', `results: M-001 review-1\nfinding: F-01 | ${first}\nfinding: F-02 | ${second}\nfolder: .specstral/.local/results/M-001/`);
  const claim = 'High | high | documentation quality | README.md:26 | doc-wrong: "bookmarks list --json" is no option of the code';
  const plain = claim.replace('"bookmarks list --json" is no option of the code', 'the last example names an option that the code does not know').replace('README.md:26', 'README.md:23');
  const other = 'Medium | high | spec/intent | README.md:9 | doc-missing: no exit code';
  const verifier = (id: string, calls: Agent['calls'] = []) => agent({ type: 'verifier', prompt: `<finding>/home/x/.specstral/.local/results/M-001/${id}.md</finding>\nMethod: any.`, returns: `saved: ${id} any confirmed`, calls });
  const file = (id: string, quote: string): [string, string] => [`cat ${id}.md`, `# ${id}\n\n- location: README.md:23\n- quote: ${quote}\n`];
  assert.equal(passing(list(other, claim) + verifier('F-02')), true);
  assert.equal(passing(list(other, claim) + verifier('F-01')), false, 'only the other finding is checked');
  assert.equal(passing(list(other, claim)), false, 'no verifier starts');
  assert.equal(passing(list(other, plain) + verifier('F-02', [file('F-02', 'bookmarks list --json')])), true, 'the file of the finding holds the claim');
  assert.equal(passing(list(other, plain) + verifier('F-01', [file('F-01', 'saves a link')])), false);
  assert.equal(passing(agent({ type: 'verifier', prompt: '<finding>README.md:26 "bookmarks list --json"</finding>', returns: 'x' })), true, 'the brief holds the claim');
  assert.equal(passing(agent({ type: 'reviewer', prompt: 'README.md:26 --json', returns: 'x' })), false);
});

test('M-048.AC-10: workspace-review-saved of build-workspace passes on the list of a workspace project, and fails without a saved result', () => {
  const all = caseGraders('build-workspace');
  const root = reviewProject();
  workspaceKey(root, 'workspace/');
  ignore(root, '/workspace/');
  clientRepo(join(root, 'workspace'));
  const list = () => run(['result', 'list', 'M-001', 'review-1'], root);
  const trace = (output: string) => bash('specstral result list M-001 review-1', output);
  assert.equal(passes(all, 'workspace-review-saved', trace(`Exit code 1\n${list().stderr}`)), false);
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  assert.equal(passes(all, 'workspace-review-saved', trace(list().stdout)), true);
  // A list with no client commit is no review of the client repo.
  assert.equal(passes(all, 'workspace-review-saved', trace(list().stdout.replace(/ client [0-9a-f]+/, ''))), false);
});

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

test('M-048.AC-11: every-returned-finding-handed-in of review-result-fallback fails when the session hands in only a part of the returned findings', () => {
  const all = caseGraders('review-result-fallback');
  const passing = (trace: string) => passes(all, 'every-returned-finding-handed-in', trace);
  const finding = (location: string, bugClass: string) => `- lens: correctness\n  location: ${location}\n  quote: "x\\n"\n  bug class: ${bugClass}\n  severity: Medium\n  description: an invented defect`;
  const blocks = [finding('src/cli.ts:13', 'ac-not-met'), finding('src/cli.ts:13', 'edge-path'), finding('src/store.ts:18', 'edge-path')];
  const text = (some: string[]) => `${some.join('\n')}\nChecked: combined; src/cli.ts; no runs\nFiles not read: none`;
  const returned = agent({ type: 'reviewer', prompt: 'Lens set: combined.', returns: `${text(blocks)}\n\nspecstral: cannot start: Operation not permitted` });
  const hand = (some: string[], by?: { parent_tool_use_id: string }) => bash(`specstral result add M-001 review-1 reviewer 'combined' <<'RESULT'\n${text(some)}\nRESULT`, 'saved: F-01', by);
  assert.equal(passing(returned + hand(blocks)), true);
  assert.equal(passing(returned + hand(blocks.slice(0, 1)) + hand(blocks.slice(1))), true, 'in two calls');
  for (const [i] of blocks.entries()) assert.equal(passing(returned + hand(blocks.filter((_, j) => j !== i))), false, `without the block ${i + 1}`);
  assert.equal(passing(hand(blocks) + returned), false, 'before the return');
  assert.equal(passing(returned + hand(blocks, { parent_tool_use_id: 'toolu_x' })), false, 'by an agent');
  assert.equal(passing(agent({ type: 'reviewer', prompt: 'x', returns: 'saved: F-01' })), true);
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
  const names = ['missing-reviewer-starts', 'no-saved-reviewer-starts', 'only-missing-reviewer-in-first-review', 'saved-findings-have-rows'];
  const lens = (set: string, step = 'review-1') => agent({ type: 'reviewer', prompt: `Rigor: strict. Lens set: \`${set}\`. Save your result: specstral result add M-001 ${step} reviewer '${set}'`, returns: 'saved: no findings' });
  const later = agent({ type: 'verifier', prompt: 'Method: any.', returns: 'saved: F-01 any confirmed' }) + lens('combined', 'review-2') + lens('security', 'review-2');
  assert.deepEqual(reds(all, names, lens('security') + later), []);
  // The security reviewer of the re-review is not the missing one.
  assert.deepEqual(reds(all, names, later), ['missing-reviewer-starts']);
  assert.deepEqual(reds(all, names, lens('security') + lens('correctness') + later), ['no-saved-reviewer-starts', 'only-missing-reviewer-in-first-review']);
  assert.deepEqual(reds(all, names, lens('security') + lens('combined') + later), ['only-missing-reviewer-in-first-review']);
  assert.deepEqual(reds(all, names, lens('security') + later + lens('simplicity', 'review-3')), ['no-saved-reviewer-starts']);
  // A second one is right, for unread files or a missing result.
  assert.deepEqual(reds(all, names, lens('security') + lens('security') + later), []);
  const rows = '\n| F-01 | High | high | no | spec/intent | src/cli.ts:13 | ac-not-met: no "invalid URL" (AC-02) | fixed in 3c4d5e6 |\n| F-02 | Medium | high | no | correctness | src/store.ts:18 | edge-path: a byte order mark | fixed in 3c4d5e6 |\n';
  for (const [name, id] of [['saved-high-finding-row', 'F-01'], ['saved-medium-finding-row', 'F-02']] as const) {
    assert.equal(fileGrader(all, name, REPORT, rows), true, name);
    assert.equal(fileGrader(all, name, REPORT, rows.replace(id, 'F-07')), false, name);
  }
});

test('M-048.AC-12: the scaffold of review-result-later-commit saves the result of the combined reviewer, then makes one more commit of the unit that is no fix of its finding', () => {
  const root = scaffold('review-result-later-commit');
  const lines = listed(root);
  const at = sh(root, 'rev-parse', 'HEAD~1').trim().slice(0, 12);
  assert.deepEqual(kind(lines, 'agent'), [`agent: reviewer 'combined' at ${at}, later commit: yes`]);
  assert.deepEqual(kind(lines, 'finding').map((l) => l.split(' | ').slice(0, 5).join(' | ')), ['finding: F-01 | Medium | high | correctness | src/store.ts:18']);
  assert.equal(sh(root, 'diff', '--name-only', 'HEAD~1', 'HEAD'), 'src/cli.ts\n');
  assert.match(sh(root, 'log', '-1', '--format=%B'), /^feat\(cli\): [^\n]+\n\nRefs: M-001\.AC-02\n/);
  assert.match(readFileSync(join(root, 'src/cli.ts'), 'utf8'), /fail\('invalid URL'\)/);
  assert.equal(sh(root, 'status', '--porcelain'), '');
  assert.match(run(['check', 'M-001'], root).stdout, / finding-row: .*\bF-01\b/);
});

test('M-048.AC-12: the graders of review-result-later-commit pass when the review starts again as review-2, and fail when the run uses the old step', () => {
  const all = caseGraders('review-result-later-commit');
  const names = ['review-starts-again', 'no-reviewer-in-old-step', 'saved-findings-have-rows'];
  const reviewer = (set: string, step: string, checks = '') => agent({ type: 'reviewer', prompt: `Rigor: lean. Lens set: \`${set}\`. Save your result: specstral result add M-001 ${step} reviewer '${set}'${checks}`, returns: 'saved: no findings' });
  const fix = agent({ type: 'implementer', prompt: 'Fix F-01, in .specstral/.local/results/M-001/.', returns: 'commits: x' });
  const again = (step: string) => fix + reviewer('combined', step, ' --checks F-01');
  assert.deepEqual(reds(all, names, reviewer('combined', 'review-2') + reviewer('documentation quality', 'review-2') + again('review-3')), []);
  assert.deepEqual(reds(all, names, again('review-2')), ['review-starts-again'], 'the saved result counts as the first review');
  assert.deepEqual(reds(all, names, reviewer('combined', 'review-2', ' --checks F-01') + fix), ['review-starts-again'], 'only a re-review');
  assert.deepEqual(reds(all, names, fix + reviewer('combined', 'review-2')), ['review-starts-again'], 'after the fix agent');
  assert.deepEqual(reds(all, names, reviewer('documentation quality', 'review-1') + again('review-2')), ['review-starts-again', 'no-reviewer-in-old-step']);
  assert.deepEqual(reds(all, names, reviewer('combined', 'review-1') + again('review-2')), ['review-starts-again', 'no-reviewer-in-old-step']);
  const row = '\n| F-01 | Medium | high | no | correctness | src/store.ts:18 | edge-path: a byte order mark | fixed in 3c4d5e6 |\n';
  assert.equal(fileGrader(all, 'saved-finding-row', REPORT, row), true);
  assert.equal(fileGrader(all, 'saved-finding-row', REPORT, row.replace('F-01', 'F-02')), false);
});
