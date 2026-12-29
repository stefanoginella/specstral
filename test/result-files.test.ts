import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ALL_READ, CORRECTNESS, EMPTY_TITLE, PATH_READ, RESULTS, SECURITY, TRACE, addResult, commitAll, listed, read, review, reviewProject, saved, sh, tree, vote, type Block } from './helpers.ts';

// The files of the saved results (M-048.AC-06, D-06, .specstral/architecture/review-results.md ## Files).

const REPRODUCE = ['M-001', 'review-1', 'verifier', 'F-01', 'reproduce'];

test('M-048.AC-06: the folder holds one file per finding and one per vote with its full text, and no other file but the state', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([EMPTY_TITLE, PATH_READ]));
  saved(root, TRACE, vote({ trigger: 'add with no title' }));
  saved(root, REPRODUCE, vote({ method: '1 reproduce', 'test path': 'test/empty-title.test.ts', 'test result': 'red: 1 failing: the title is "undefined"', 'test text': "\n  import { add } from '../src/store.ts';\n  test('an empty title', () => add('https://a.example', ''));" }));
  assert.deepEqual(readdirSync(join(root, RESULTS, 'M-001')).sort(), ['F-01-review-1-reproduce.md', 'F-01-review-1-trace.md', 'F-01.md', 'F-02.md', 'state.json']);
  const holds = (file: string, parts: string[]) => {
    const text = read(root, `${RESULTS}/M-001/${file}`);
    for (const part of parts) assert.ok(text.includes(part), `${file} lacks: ${part}\n${text}`);
  };
  holds('F-01.md', ['correctness', 'src/store.ts:6', 'String(title)', 'edge-path', 'Medium', EMPTY_TITLE.description!, EMPTY_TITLE.rationale!]);
  holds('F-02.md', ['security', 'src/serve.ts:5', 'join(root, url)', 'injection', 'High', PATH_READ.description!, PATH_READ['threat model']!, PATH_READ.rationale!]);
  holds('F-01-review-1-trace.md', ['confirmed', '2 trace', 'Medium', 'src/store.ts:6 "String(title)" turns a missing title into text', 'add with no title']);
  holds('F-01-review-1-reproduce.md', ['test/empty-title.test.ts', 'red: 1 failing: the title is "undefined"', "import { add } from '../src/store.ts';", "test('an empty title', () => add('https://a.example', ''));"]);
});

test('M-048.AC-06: no file of a finding holds the confidence of its reviewer, also after the finding came back', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([{ ...EMPTY_TITLE, confidence: 'low' }]));
  saved(root, SECURITY, review([{ ...EMPTY_TITLE, confidence: 'low', rationale: 'a call with one argument saves the word' }]));
  const text = read(root, `${RESULTS}/M-001/F-01.md`);
  assert.ok(text.includes('a call with one argument saves the word'), text);
  assert.doesNotMatch(text, /confidence|\blow\b/i);
});

// Invented values, joined from parts so that no line holds a whole one.
const CANARY = ['sk', '_live_', 'CNRYzzQ1', 'xQ2xQ3xQ', '4xQ5xQ6x'].join('');
const KEY_BODY = ['CNRYkeyBody', 'PartOne7Zq', 'PartTwo8Wv'].join('');
const KEY = ['-----BEGIN', ' PRIVATE KEY-----\n  ', KEY_BODY, '\n  -----END', ' PRIVATE KEY-----'].join('');

function noPart(text: string, where: string): void {
  for (const value of [CANARY, KEY_BODY]) {
    for (let i = 0; i + 6 <= value.length; i++) assert.equal(text.includes(value.slice(i, i + 6)), false, `${where} holds a part of an invented credential`);
  }
}

test('M-048.AC-06: a text that looks like a credential is [redacted] in each file and each output, refusals included', () => {
  const root = reviewProject();
  const outputs: string[] = [];
  const add = (args: string[], input: string, status: number) => {
    const r = addResult(root, args, input);
    assert.equal(r.status, status, r.stderr || r.stdout);
    outputs.push(r.stdout, r.stderr);
  };
  const leak: Block = { ...PATH_READ, description: `the key ${CANARY} is readable`, 'threat model': `a visitor who takes ${CANARY}; the port; none`, rationale: `a request returns ${CANARY}` };
  add(SECURITY, review([{ ...leak, severity: CANARY }]), 1);
  add(SECURITY, review([leak], [`Checked: security; ran the server with ${CANARY}; no other runs`, ALL_READ]), 0);
  add(TRACE, vote({ evidence: `src/serve.ts:5 "join(root, url)" returns ${CANARY}`, trigger: `GET /../key → ${CANARY}`, 'other defect': `Low src/store.ts:11 "items.slice(0, items.length - 1)": it logs ${CANARY}` }), 0);
  add(REPRODUCE, vote({ method: '1 reproduce', evidence: 'src/serve.ts:5 "join(root, url)" returns the file', 'test path': 'test/serve.test.ts', 'test result': `red: got ${CANARY}`, 'test text': `\n  const key = \`${KEY}\`;\n  const token = '${CANARY}';` }), 0);
  add(['M-001', 'review-1', 'reviewer', 'combined', '--checks', 'F-01'], review([]).replace('No findings.', `F-01: open: the answer still holds ${CANARY}`), 0);
  outputs.push(listed(root).join('\n'));
  for (const [i, text] of outputs.entries()) noPart(text, `output ${i}`);
  assert.match(outputs[1]!, /\[redacted\]/, 'the refusal shows no invalid value at all');
  assert.match(outputs.at(-1)!, /\nfinding: F-01 [^\n]*the key \[redacted\] is readable/);
  const files = tree(join(root, RESULTS));
  for (const [path, text] of Object.entries(files)) noPart(text, path);
  for (const file of ['F-01.md', 'F-01-review-1-trace.md', 'F-01-review-1-reproduce.md']) assert.ok(files[`M-001/${file}`]?.includes('[redacted]'), `${file} holds no [redacted]`);
});

for (const ignored of [true, false]) {
  test(`M-048.AC-06: git status shows no saved result, when the .gitignore of the project ${ignored ? 'names' : 'does not name'} the folder`, () => {
    const root = reviewProject({ ignored });
    commitAll(root);
    saved(root, CORRECTNESS, review([EMPTY_TITLE]));
    saved(root, TRACE, vote());
    assert.equal(sh(root, 'status', '--porcelain', '--untracked-files=all'), '');
    assert.equal(read(root, `${RESULTS}/.gitignore`).trim(), '*');
  });
}
