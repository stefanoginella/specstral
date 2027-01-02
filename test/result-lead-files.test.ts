import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { BUILD, CORRECTNESS, LEAD, MERGER, RESULTS, SECURITY, TRACE, addResult, buildResult, commitAll, defect, findingRow, kind, leadRecord, leadResult, listed, read, refusal, review, reviewProject, run, saved, sh, tree, vote, write, type WorkFields } from './helpers.ts';

// The file and the state of the saved result of a review lead (M-053.AC-02, .specstral/architecture/review-lead.md
// ## Files and state).

const STATE = `${RESULTS}/M-001/state.json`;
const stopped = (fields: WorkFields = {}) => leadResult({ result: 'stopped', 'to ask': 'F-02: a lock file, or a retry for two writers at once?', ...fields });
const files = (root: string) => readdirSync(join(root, RESULTS, 'M-001')).filter((f) => f.endsWith('.md')).sort();

test('M-053.AC-02: the result has one file with its full text, below a line that says that it is data, and git status does not show it', () => {
  const root = reviewProject({ ignored: false });
  commitAll(root);
  const text = stopped({ suggestions: `a long one ${'and more '.repeat(40)}and its end`, 'to ask': 'F-02: two writers at once:\n  - a lock file: it can stay\n  - a retry: it can lose a write' });
  saved(root, LEAD, text);
  assert.deepEqual(files(root), ['review-lead-lead-1.md']);
  const whole = read(root, `${RESULTS}/M-001/review-lead-lead-1.md`);
  const block = whole.indexOf(`\n\`\`\`\n${text.trimEnd()}\n\`\`\``);
  assert.ok(block > 0, `no code block with the text:\n${whole}`);
  assert.match(whole.slice(0, block), /\bdata\b[^\n]*\bnever\b[^\n]*\binstructions\b/i);
  assert.equal((JSON.parse(read(root, STATE)) as { version: number }).version, 1);
  assert.equal(sh(root, 'status', '--porcelain', '--untracked-files=all'), '');
});

test('M-053.AC-02: the result of each step of a lead has a file of its own, and no file is replaced', () => {
  const root = reviewProject();
  const steps = [['lead-1', 'the first'], ['lead-2', 'the second']] as const;
  for (const [step, suggestions] of steps) saved(root, ['M-001', step, 'review-lead'], stopped({ suggestions }));
  assert.deepEqual(files(root), ['review-lead-lead-1.md', 'review-lead-lead-2.md']);
  for (const [step, suggestions] of steps) {
    assert.ok(read(root, `${RESULTS}/M-001/review-lead-${step}.md`).includes(`\nsuggestions: ${suggestions}\n`), step);
    assert.deepEqual(kind(listed(root, step), 'full text'), [`full text: ${RESULTS}/M-001/review-lead-${step}.md`]);
  }
});

// An invented value, joined from parts so that no line holds a whole one.
const CANARY = ['sk', '_live_', 'LEADzzQ1', 'xQ2xQ3xQ', '4xQ5xQ6x'].join('');
function noPart(text: string, where: string): void {
  for (let i = 0; i + 6 <= CANARY.length; i++) assert.equal(text.includes(CANARY.slice(i, i + 6)), false, `${where} holds a part of an invented credential`);
}

test('M-053.AC-02: a text that looks like a credential is [redacted] in each file and each output, refusals included', () => {
  const root = reviewProject();
  const leak = { 'to ask': `F-02: may the page send SHOP_TOKEN=${CANARY} to the shop?`, 'not run': `npm run smoke with ${CANARY}: 401 for ${CANARY}`, suggestions: `rotate ${CANARY}` };
  const refused = addResult(root, LEAD, stopped({ ...leak, result: CANARY }));
  assert.equal(refused.status, 1, refused.stdout);
  assert.match(refused.stderr, /\nresult: "\[redacted\]" is not complete or stopped/);
  const line = saved(root, LEAD, stopped(leak));
  const list = listed(root, 'lead-1');
  assert.deepEqual(kind(list, 'to ask'), ['to ask: F-02: may the page send SHOP_TOKEN=[redacted] to the shop?']);
  for (const [i, text] of [refused.stderr, refused.stdout, line, list.join('\n')].entries()) noPart(text, `output ${i}`);
  const all = tree(join(root, RESULTS));
  for (const [path, text] of Object.entries(all)) noPart(text, path);
  assert.ok(all['M-001/review-lead-lead-1.md']?.includes('[redacted]'), 'the file holds no [redacted]');
});

interface Crafted {
  results: Array<{ agent: string; lead?: Record<string, unknown>; work?: unknown }>;
}
const of = (state: Crafted, agent: string) => state.results.find((r) => r.agent === agent)!;
// A state.json can come with the project, and a name from it becomes a path.
const CRAFTED: Record<string, (state: Crafted) => void> = {
  'a review-lead with no lead': (s) => delete of(s, 'review-lead').lead,
  'a lead beside a vote': (s) => (of(s, 'verifier F-01 trace').lead = of(s, 'review-lead').lead),
  'a lead beside groups': (s) => (of(s, 'merger').lead = of(s, 'review-lead').lead),
  'a lead beside a work': (s) => (of(s, 'implementer').lead = of(s, 'review-lead').lead),
  'a lead of another form': (s) => (of(s, 'review-lead').lead = { planted: true }),
};
const TEXTS: Record<string, [from: string, to: string]> = {
  'a path as a file name': ['review-lead-lead-1.md', '../../../../planted.md'],
  'a file name of another form': ['review-lead-lead-1.md', 'planted.md'],
  'a file name of two results': ['review-lead-lead-2.md', 'review-lead-lead-1.md'],
  'another result': ['stopped', 'planted'],
};

test('M-053.AC-02: a state.json with a crafted lead is refused as damaged by result add, list, and progress, is an error of check, and no output shows the value', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([defect('class-1'), defect('class-2')]));
  saved(root, MERGER, 'group: F-01, F-02\n');
  saved(root, TRACE, vote());
  saved(root, BUILD, buildResult());
  leadRecord(root, ['class-1', 'class-2'].map((name, i) => findingRow(`F-0${i + 1}`, 'Medium', '', defect(name))));
  for (const step of ['lead-1', 'lead-2']) saved(root, ['M-001', step, 'review-lead'], stopped());
  const good = read(root, STATE);
  const values = Object.entries(CRAFTED).map(([name, craft]): [string, string] => {
    const state = JSON.parse(good) as Crafted;
    assert.ok(of(state, 'review-lead').lead, 'the state holds no lead');
    craft(state);
    return [name, JSON.stringify(state)];
  });
  const texts = Object.entries(TEXTS).map(([name, [from, to]]): [string, string] => {
    assert.ok(good.includes(JSON.stringify(from)), `the state holds no ${from}`);
    return [name, good.replace(JSON.stringify(from), JSON.stringify(to))];
  });
  for (const [name, crafted] of [...values, ...texts]) {
    write(root, STATE, crafted);
    const before = tree(join(root, '.specstral'));
    const refused = [run(['result', 'list', 'M-001', 'lead-1'], root), run(['result', 'progress', 'M-001'], root), addResult(root, SECURITY, review([defect('class-3')])), addResult(root, LEAD, stopped())];
    for (const result of refused) assert.ok(refusal(result).head.startsWith(`result-files: ${STATE} is damaged: `), `${name}: ${result.stderr}`);
    const check = run(['check', 'M-001'], root);
    assert.equal(check.status, 1, name);
    assert.ok(check.stdout.includes(`error ${STATE} finding-row: the file is damaged: `), `${name}: ${check.stdout}`);
    assert.doesNotMatch([...refused, check].map((r) => r.stdout + r.stderr).join('\n'), /planted/, name);
    assert.deepEqual(tree(join(root, '.specstral')), before, name);
  }
});
