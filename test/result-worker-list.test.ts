import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BUILD, EMPTY_TITLE, TESTS, VERIFY, buildResult, checkResult, kind, listed, review, reviewProject, saved, sh, testsResult, workCommit } from './helpers.ts';

// The short status of a test writer, an implementer, and a checker in `specstral result list` (M-050.AC-04,
// .specstral/architecture/worker-results.md ## List).

const FOLDER = '.specstral/.local/results/M-001';
const at = (root: string) => `at ${sh(root, 'rev-parse', 'HEAD').trim().slice(0, 12)}, later commit: no`;

test('M-050.AC-04: the block of an implementer has each kind of line, in order, and the number of its passed checks', () => {
  const root = reviewProject();
  const [first, second] = [workCommit(root).slice(0, 8), workCommit(root, 'feat(cli): add the list')];
  const choice = 'a lock file or a retry for two writers at once: the file can stay after a crash, and the retry can lose a write';
  saved(root, BUILD, `${buildResult({
    commits: `\n  - ${first} feat(cli): add the cart (Refs: M-001.T-01)\n  - ${second} feat(cli): add the list`,
    pass: ['npm test: 4 passed', 'npm run build: clean', 'npm run types: clean'],
    fail: ['npm run lint: 2 errors in src/store.ts', 'npm run size: 12 kB, at most 10 kB'],
    'not run': 'npm run e2e: no browser here',
    open: '\n  - AC-02: add still accepts a URL without a scheme\n  - AC-04: no time limit is met',
    'wrong AC tests': 'test/list.test.ts, "list prints the newest first": the spec asks for the oldest first',
    'major HOW choices': choice,
    'live writes': 'pubhost deploy web --site bookmarks',
    later: '\n  - M-001.AC-03, M-001.AC-05: list is T-02\n  - M-001.AC-06: import is T-03',
    'red runs': 'test/add-empty-title.repro.test.ts: 1 failing: title is "undefined"',
    'not reproduced': 'F-04: no input gives an empty file',
    extras: 'a `--json` output for list would help scripts',
  })}rotate: SHOP_TOKEN (seen in src/config.ts:3)\n`);
  assert.deepEqual(listed(root, 'build-1'), [
    'results: M-001 build-1',
    `agent: implementer ${at(root)}`,
    `full text: ${FOLDER}/implementer-build-1.md`,
    `commit: ${first} feat(cli): add the cart (Refs: M-001.T-01)`,
    `commit: ${second} feat(cli): add the list`,
    'fail: npm run lint | 2 errors in src/store.ts',
    'fail: npm run size | 12 kB, at most 10 kB',
    'not run: npm run e2e | no browser here',
    'open: AC-02: add still accepts a URL without a scheme',
    'open: AC-04: no time limit is met',
    'wrong AC test: test/list.test.ts, "list prints the newest first": the spec asks for the oldest first',
    `major HOW choice: ${choice}`,
    'live write: pubhost deploy web --site bookmarks',
    'later: M-001.AC-03 | list is T-02',
    'later: M-001.AC-05 | list is T-02',
    'later: M-001.AC-06 | import is T-03',
    'red run: test/add-empty-title.repro.test.ts: 1 failing: title is "undefined"',
    'not reproduced: F-04: no input gives an empty file',
    'suggestion: a `--json` output for list would help scripts',
    'passed: 3',
    'rotate: SHOP_TOKEN (seen in src/config.ts:3)',
    `folder: ${FOLDER}/`,
  ]);
});

test('M-050.AC-04: the block of a test writer has its commits, its red run, and the numbers of its tests and map lines', () => {
  const root = reviewProject();
  const harness = workCommit(root, 'build: add the test runner', 'package.json');
  const commit = workCommit(root, 'test(cli): add the AC tests', 'test/cart.test.ts');
  const map = [1, 2, 3].map((n) => `\n  - M-001.AC-0${n}: workspace/test/cart.test.js: the cart shows ${n}`).join('');
  saved(root, TESTS, testsResult(commit, { 'harness commit': `${harness} build: add the test runner`, map, suggested: 'a test of a cart with 1,000 items', open: 'AC-04: no test can check that the page looks calm' }));
  assert.deepEqual(listed(root, 'tests-1'), [
    'results: M-001 tests-1',
    `agent: test-writer ${at(root)}`,
    `full text: ${FOLDER}/test-writer-tests-1.md`,
    `commit: ${commit} test(cli): add the AC tests of the cart`,
    `harness commit: ${harness} build: add the test runner`,
    'open: AC-04: no test can check that the page looks calm',
    'red run: npm test | 3 failing: src/cart.ts does not exist yet',
    'suggestion: a test of a cart with 1,000 items',
    'tests: 1',
    'map: 3',
    `folder: ${FOLDER}/`,
  ]);
});

test('M-050.AC-04: the block of a checker has its result, and of the passed checks only the session checks of an AC have a line', () => {
  const root = reviewProject();
  saved(root, VERIFY, checkResult({
    pass: ['npm test: 9 passed', 'AC-03 session check: npm run demo -- list: 5 bookmarks listed', 'session check of the site: it starts', 'AC-test commit 1a2b3c4 red: npm test: 3 failing'],
    fail: 'DoD "README documents each command": README.md has no `list` section',
    'not run': 'AC-02 session check: the session runs it',
    skipped: 'the visual check: no UI',
    result: 'fail',
  }));
  assert.deepEqual(listed(root, 'verify-1'), [
    'results: M-001 verify-1',
    `agent: checker ${at(root)}`,
    `full text: ${FOLDER}/checker-verify-1.md`,
    'result: fail',
    'fail: DoD "README documents each command" | README.md has no `list` section',
    'not run: AC-02 session check | the session runs it',
    'skipped: the visual check | no UI',
    'pass: AC-03 session check | npm run demo -- list: 5 bookmarks listed',
    'passed: 4',
    `folder: ${FOLDER}/`,
  ]);
});

test('M-050.AC-04: a text of 251 characters is cut to its first 249 and an ellipsis, and one of 250 stands in full', () => {
  const root = reviewProject();
  const texts = [250, 251].map((n) => `${'word '.repeat(60).slice(0, n - 3)}end`);
  const [whole, cut] = [texts[0]!, `${texts[1]!.slice(0, 249)}…`];
  // Two failed checks have two names (M-050 D-10).
  const fields: Array<[field: string, line: string, names: [string, string]]> = [
    ['fail', 'fail', ['npm run lint', 'npm run build']],
    ['not run', 'not run', ['npm run e2e', 'npm run e2e']],
    ['open', 'open', ['', '']],
    ['red runs', 'red run', ['', '']],
    ['not reproduced', 'not reproduced', ['', '']],
    ['extras', 'suggestion', ['', '']],
  ];
  saved(root, BUILD, buildResult(Object.fromEntries(fields.map(([field, , names]) => [field, texts.map((text, i) => `${names[i] && `${names[i]}: `}${text}`)]))));
  const lines = listed(root, 'build-1');
  for (const [, line, names] of fields) assert.deepEqual(kind(lines, line), [whole, cut].map((text, i) => `${line}: ${names[i] && `${names[i]} | `}${text}`));
});

// M-050 F-22: the kinds of a text that the test above has not, each cut in the same way.
test('M-050.AC-04: a commit, a later AC test, a skipped check, a session check, and both parts of the red run of a test writer are cut too', () => {
  const root = reviewProject();
  const long = (start = '') => `${start}${'word '.repeat(80)}`.slice(0, 297) + 'end';
  const cut = (text: string) => `${text.slice(0, 249)}…`;
  const commit = workCommit(root);
  const [subject, command, summary, text] = [long(`${commit} feat(cli): `), long('npm test -- '), long('3 failing: '), long()];
  saved(root, TESTS, testsResult(commit, { commit: subject, 'harness commit': subject, 'red-run command': command, 'failure summary': summary, suggested: text, open: text }));
  const tests = listed(root, 'tests-1');
  for (const line of ['commit', 'harness commit']) assert.deepEqual(kind(tests, line), [`${line}: ${cut(subject)}`]);
  assert.deepEqual(kind(tests, 'red run'), [`red run: ${cut(command)} | ${cut(summary)}`]);
  for (const line of ['suggestion', 'open']) assert.deepEqual(kind(tests, line), [`${line}: ${cut(text)}`]);
  saved(root, BUILD, buildResult({ commits: subject, later: `M-001.AC-03, M-001.AC-04: ${text}` }));
  assert.deepEqual(kind(listed(root, 'build-1'), 'commit'), [`commit: ${cut(subject)}`]);
  assert.deepEqual(kind(listed(root, 'build-1'), 'later'), ['03', '04'].map((n) => `later: M-001.AC-${n} | ${cut(text)}`));
  saved(root, VERIFY, checkResult({ pass: `AC-03 session check: ${text}`, skipped: `the visual check: ${text}` }));
  assert.deepEqual(kind(listed(root, 'verify-1'), 'pass'), [`pass: AC-03 session check | ${cut(text)}`]);
  assert.deepEqual(kind(listed(root, 'verify-1'), 'skipped'), [`skipped: the visual check | ${cut(text)}`]);
});

test('M-050.AC-04: wrong AC tests, major HOW choices, and live writes of 900 characters stand in full, on one line each', () => {
  const root = reviewProject();
  const long = `${'word '.repeat(180).slice(0, 897)}end`;
  assert.equal(long.length, 900);
  saved(root, BUILD, buildResult({ 'wrong AC tests': long, 'major HOW choices': long, 'live writes': long }));
  const lines = listed(root, 'build-1');
  for (const name of ['wrong AC test', 'major HOW choice', 'live write']) assert.deepEqual(kind(lines, name), [`${name}: ${long}`]);
});

test('M-050.AC-04: a "|" in a name or a text stands as "\\|", so it adds no field', () => {
  const root = reviewProject();
  saved(root, BUILD, buildResult({ fail: 'grep -c x | wc: 2 | 3 lines', open: 'AC-02: a | b', 'live writes': 'echo x | pubhost secrets import' }));
  const lines = listed(root, 'build-1');
  assert.deepEqual(kind(lines, 'fail'), ['fail: grep -c x \\| wc | 2 \\| 3 lines']);
  assert.deepEqual(kind(lines, 'open'), ['open: AC-02: a \\| b']);
  assert.deepEqual(kind(lines, 'live write'), ['live write: echo x \\| pubhost secrets import']);
});

test('M-050.AC-04: a result with nothing to say has no line for it', () => {
  const root = reviewProject();
  saved(root, BUILD, buildResult());
  assert.deepEqual(listed(root, 'build-1'), ['results: M-001 build-1', `agent: implementer ${at(root)}`, `full text: ${FOLDER}/implementer-build-1.md`, 'passed: 1', `folder: ${FOLDER}/`]);
});

test('M-050.AC-04: each result of a step has its own block, in the order of the saves, after all agent: lines and before the findings', () => {
  const root = reviewProject();
  const step = 'fix-1';
  saved(root, ['M-001', step, 'reviewer', 'combined'], review([EMPTY_TITLE]));
  saved(root, ['M-001', step, 'implementer'], buildResult({ open: 'F-01: no fix found' }));
  saved(root, ['M-001', step, 'checker'], checkResult());
  saved(root, ['M-001', step, 'implementer'], buildResult({ pass: ['npm test: 7 passed', 'npm run lint: clean'] }));
  assert.deepEqual(listed(root, step), [
    `results: M-001 ${step}`,
    `agent: reviewer 'combined' ${at(root)}`,
    `agent: implementer ${at(root)}`,
    `agent: checker ${at(root)}`,
    `agent: implementer ${at(root)}`,
    `full text: ${FOLDER}/implementer-fix-1.md`,
    'open: F-01: no fix found',
    'passed: 1',
    `full text: ${FOLDER}/checker-fix-1.md`,
    'result: pass',
    'passed: 1',
    `full text: ${FOLDER}/implementer-fix-1-2.md`,
    'passed: 2',
    'finding: F-01 | Medium | high | correctness | src/store.ts:6 | edge-path: an empty title is saved as "undefined"',
    `folder: ${FOLDER}/`,
  ]);
});
