import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { BUILD, RESULTS, TESTS, VERIFY, addResult, buildResult, checkResult, commitAll, kind, listed, read, reviewProject, reviewQuick, run, saved, sh, testsResult, tree, workCommit } from './helpers.ts';

// The files of the saved results of a test writer, an implementer, and a checker (M-050.AC-05,
// .specstral/architecture/worker-results.md ## Files and state).

const files = (root: string, id = 'M-001') => readdirSync(join(root, RESULTS, id)).filter((f) => f.endsWith('.md')).sort();
const file = (root: string, name: string) => read(root, `${RESULTS}/M-001/${name}`);

test('M-050.AC-05: each result has one file with its full text as the agent wrote it, below a line that says that it is data', () => {
  const root = reviewProject();
  const texts: Array<[name: string, args: string[], text: string]> = [
    ['test-writer-tests-1.md', TESTS, testsResult(workCommit(root), { map: '\n  - M-001.AC-01: workspace/test/cart.test.js: the cart shows 1\n  - M-001.AC-02: workspace/test/cart.test.js: the cart shows 2' })],
    ['implementer-build-1.md', BUILD, buildResult({ 'major HOW choices': 'two writers at once:\n  - a lock file: it can stay\n  - a retry: it can lose a write', open: `AC-02: ${'a long reason '.repeat(30)}and its end` })],
    ['checker-verify-1.md', VERIFY, checkResult({ pass: ['npm test: 9 passed', 'npm run lint: clean'] })],
  ];
  for (const [, args, text] of texts) saved(root, args, text);
  assert.deepEqual(files(root), texts.map(([name]) => name).sort());
  for (const [name, , text] of texts) {
    const whole = file(root, name);
    const block = whole.indexOf(`\n\`\`\`\n${text.trimEnd()}\n\`\`\``);
    assert.ok(block > 0, `${name} does not hold the text in a code block:\n${whole}`);
    assert.match(whole.slice(0, block), /\bdata\b[^\n]*\bnever\b[^\n]*\binstructions\b/i);
  }
});

test('M-050.AC-05: a code fence in the text does not end the code block of the file', () => {
  const root = reviewProject();
  saved(root, BUILD, buildResult({ open: 'AC-02: this fails:\n    ```\n    npm test\n    ```\n    and stays red' }));
  const whole = file(root, 'implementer-build-1.md');
  const fence = /\n(`{3,}|~{3,})[^\n`]*\ncommits: none\n/.exec(whole)?.[1];
  assert.ok(fence, whole);
  const end = whole.indexOf(`\n${fence}`, whole.indexOf('commits: none'));
  assert.ok(end > whole.indexOf('and stays red'), `the block ends inside the text:\n${whole}`);
});

test('M-050.AC-05: the same agent that saves again in one step gets a file of its own, and no file is replaced', () => {
  const root = reviewProject();
  const save = (step: string, open: string) => saved(root, ['M-001', step, 'implementer'], buildResult({ open }));
  for (const open of ['AC-01: first', 'AC-01: second', 'AC-01: third']) save('build-1', open);
  assert.deepEqual(files(root), ['implementer-build-1-2.md', 'implementer-build-1-3.md', 'implementer-build-1.md']);
  for (const [name, open] of [['implementer-build-1.md', 'first'], ['implementer-build-1-2.md', 'second'], ['implementer-build-1-3.md', 'third']] as const) assert.match(file(root, name), new RegExp(`\nopen: AC-01: ${open}\n`));
  assert.deepEqual(kind(listed(root, 'build-1'), 'full text'), ['', '-2', '-3'].map((n) => `full text: ${RESULTS}/M-001/implementer-build-1${n}.md`));
});

test('M-050.AC-05: a name that a result of another step has already is not taken for a second save', () => {
  const root = reviewProject();
  const save = (step: string, open: string) => saved(root, ['M-001', step, 'implementer'], buildResult({ open }));
  save('build-1', 'AC-01: first');
  save('build-1-2', 'AC-01: another step');
  save('build-1', 'AC-01: second');
  assert.match(file(root, 'implementer-build-1-2.md'), /\nopen: AC-01: another step\n/);
  assert.match(file(root, 'implementer-build-1-3.md'), /\nopen: AC-01: second\n/);
});

// An invented value, joined from parts so that no line holds a whole one.
const CANARY = ['sk', '_live_', 'CNRYzzQ1', 'xQ2xQ3xQ', '4xQ5xQ6x'].join('');
function noPart(text: string, where: string): void {
  for (let i = 0; i + 6 <= CANARY.length; i++) assert.equal(text.includes(CANARY.slice(i, i + 6)), false, `${where} holds a part of an invented credential`);
}

test('M-050.AC-05: a text that looks like a credential is [redacted] in each file and each output, refusals and the rule failed-check included', () => {
  const root = reviewProject();
  const outputs: string[] = [];
  const add = (args: string[], input: string, status: number) => {
    const r = addResult(root, args, input);
    assert.equal(r.status, status, r.stderr || r.stdout);
    outputs.push(r.stdout, r.stderr);
  };
  const leak = {
    fail: `npm run smoke with ${CANARY}: the server answers 401 for ${CANARY}`,
    'live writes': `pubhost secrets set SHOP_TOKEN=${CANARY}`,
    // The value stands where the text is cut.
    open: `AC-02: ${'x '.repeat(116)}${CANARY} is refused by the shop, and more text comes after it`,
  };
  add(BUILD, `The key is ${CANARY}\n${buildResult(leak)}`, 1);
  add(VERIFY, checkResult({ result: CANARY }), 1);
  add(TESTS, testsResult(workCommit(root), { 'failure summary': `3 failing: 401 for ${CANARY}`, suggested: `a test with ${CANARY}` }), 0);
  add(BUILD, buildResult(leak), 0);
  add(VERIFY, checkResult({ fail: leak.fail, result: 'fail' }), 0);
  for (const step of ['tests-1', 'build-1', 'verify-1']) outputs.push(listed(root, step).join('\n'));
  // The message of failed-check holds the name of the check, in the warning of check and in the refusal of set done.
  const check = run(['check', 'M-001'], root);
  assert.equal(check.status, 0, check.stdout);
  assert.match(check.stdout, / failed-check: the check "npm run smoke with \[redacted\]" /);
  const done = run(['set', 'M-001', 'done'], root);
  assert.equal(done.status, 1, done.stdout);
  assert.match(done.stderr, /^failed-check: [\s\S]*npm run smoke with \[redacted\]/);
  outputs.push(check.stdout + check.stderr, done.stdout + done.stderr);
  for (const [i, text] of outputs.entries()) noPart(text, `output ${i}`);
  assert.match(outputs.join('\n'), /\nresult: "\[redacted\]" is not pass or fail/);
  assert.match(outputs.join('\n'), /\nlive write: pubhost secrets set SHOP_TOKEN=\[redacted\]\n/);
  assert.match(outputs.join('\n'), /\nfail: npm run smoke with \[redacted\] \| the server answers 401 for \[redacted\]\n/);
  const all = tree(join(root, RESULTS));
  for (const [path, text] of Object.entries(all)) noPart(text, path);
  for (const name of ['test-writer-tests-1.md', 'implementer-build-1.md', 'checker-verify-1.md']) assert.ok(all[`M-001/${name}`]?.includes('[redacted]'), `${name} holds no [redacted]`);
});

test('M-050.AC-05: git status shows no saved result, also when the .gitignore of the project does not name the folder', () => {
  const root = reviewProject({ ignored: false });
  commitAll(root);
  saved(root, BUILD, buildResult());
  saved(root, VERIFY, checkResult());
  assert.equal(sh(root, 'status', '--porcelain', '--untracked-files=all'), '');
});

test('M-050.AC-05: set released removes the files of the released unit, and no file of another unit', () => {
  const root = reviewProject();
  reviewQuick(root);
  for (const id of ['M-001', 'Q-001']) {
    saved(root, [id, 'build-1', 'implementer'], buildResult());
    saved(root, [id, 'verify-1', 'checker'], checkResult());
    assert.deepEqual(files(root, id), ['checker-verify-1.md', 'implementer-build-1.md']);
  }
  const released = (id: string, unit = id) => {
    for (const args of [[unit, 'done'], [id, 'released']]) {
      const r = run(['set', ...args], root);
      assert.equal(r.status, 0, r.stderr);
      assert.equal(r.stderr, '');
    }
  };
  released('Q-001');
  assert.equal(existsSync(join(root, RESULTS, 'Q-001')), false);
  assert.equal(files(root).length, 2);
  released('I-001', 'M-001');
  assert.equal(existsSync(join(root, RESULTS, 'M-001')), false);
});
