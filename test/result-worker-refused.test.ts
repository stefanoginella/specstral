import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BUILD, TESTS, VERIFY, buildResult, checkResult, refusedForm, saved, seededResults, testsResult, workCommit } from './helpers.ts';

// `specstral result add` refuses a result of a test writer, an implementer, or a checker with a wrong form, names
// each problem, and saves nothing (M-050.AC-02, .specstral/architecture/worker-results.md ## Refusals).

const lineOf = (text: string, start: string): number => text.split('\n').findIndex((l) => l.startsWith(start)) + 1;

test('M-050.AC-02: a result without one of its fields is refused, and the line names the field', () => {
  const root = seededResults();
  const commit = workCommit(root);
  for (const field of ['commit', 'harness commit', 'red-run command', 'failure summary', 'tests', 'map', 'suggested']) refusedForm(root, TESTS, testsResult(commit, { [field]: undefined }), [`${field}: missing`]);
  for (const field of ['commits', 'later', 'wrong AC tests', 'major HOW choices', 'live writes', 'red runs', 'not reproduced', 'open', 'extras']) refusedForm(root, BUILD, buildResult({ [field]: undefined }), [`${field}: missing`]);
  refusedForm(root, VERIFY, checkResult({ result: undefined }), ['result: missing']);
});

test('M-050.AC-02: a field with no value is missing too', () => {
  const root = seededResults();
  refusedForm(root, TESTS, testsResult(workCommit(root), { 'failure summary': '' }), ['failure summary: missing']);
  refusedForm(root, BUILD, buildResult({ open: '' }), ['open: missing']);
});

// Without this, an empty `fail:` beside a passed check counts as no failed check (M-050 F-16).
test('M-050.AC-02: an optional field that stands there with no value is missing too', () => {
  const root = seededResults();
  for (const field of ['fail', 'not run']) refusedForm(root, BUILD, buildResult({ [field]: '' }), [`${field}: missing`]);
  for (const field of ['fail', 'not run', 'skipped']) refusedForm(root, VERIFY, checkResult({ [field]: '' }), [`${field}: missing`]);
  refusedForm(root, TESTS, testsResult(workCommit(root), { open: '' }), ['open: missing']);
});

test('M-050.AC-02: a result of an implementer or a checker that names no check is refused', () => {
  const root = seededResults();
  refusedForm(root, BUILD, buildResult({ pass: undefined }), ['pass, fail, or not run: missing']);
  refusedForm(root, BUILD, buildResult({ pass: undefined, 'not run': 'none' }), ['pass, fail, or not run: missing']);
  refusedForm(root, VERIFY, 'result: pass\n', ['pass, fail, not run, or skipped: missing']);
});

test('M-050.AC-02: a field that has one value and is given twice is refused', () => {
  const root = seededResults();
  const commit = workCommit(root);
  const [entry, map] = [`${commit} feat(cli): add the cart`, 'M-001.AC-03: the list is T-02'];
  for (const [field, value] of [['commit', entry], ['harness commit', 'none'], ['red-run command', 'npm test'], ['failure summary', '3 failing: x']] as const) refusedForm(root, TESTS, testsResult(commit, { [field]: [value, value] }), [`${field}: given twice`]);
  refusedForm(root, BUILD, buildResult({ commits: [entry, entry] }), ['commits: given twice']);
  refusedForm(root, BUILD, buildResult({ later: [map, map] }), ['later: given twice']);
  refusedForm(root, VERIFY, checkResult({ result: ['pass', 'pass'] }), ['result: given twice']);
});

test('M-050.AC-02: "none" beside an entry is refused with the number of entries', () => {
  const root = seededResults();
  refusedForm(root, BUILD, buildResult({ open: ['none', 'AC-02: the cart shows no zero'] }), ['open: none beside 1 entry']);
  refusedForm(root, BUILD, buildResult({ 'live writes': ['pubhost deploy web', 'none', 'pubhost domains add bookmarks links.example.com'] }), ['live writes: none beside 2 entries']);
});

test('M-050.AC-02: a line that belongs to no field is refused with its line number in stdin', () => {
  const root = seededResults();
  const commit = workCommit(root);
  const late = 'All other work is done.\n';
  refusedForm(root, BUILD, `Here is my result.\n${buildResult()}`, ['line 1: belongs to no field']);
  const middle = buildResult().replace('later:', `${late}later:`);
  refusedForm(root, BUILD, middle, [`line ${lineOf(middle, late.trim())}: belongs to no field`]);
  const fenced = `\`\`\`\n${testsResult(commit)}${late}\`\`\`\n`;
  refusedForm(root, TESTS, fenced, [`line ${lineOf(fenced, late.trim())}: belongs to no field`]);
  const last = `${checkResult()}${late}`;
  refusedForm(root, VERIFY, last, [`line ${lineOf(last, late.trim())}: belongs to no field`]);
});

test('M-050.AC-02: the old checks: line of an implementer is refused, and the line gives the new form', () => {
  const old = buildResult({ pass: undefined }).replace('later:', 'checks: npm test: 4 passed; npm run lint: clean\npass: npm test: 4 passed\nlater:');
  assert.equal(lineOf(old, 'checks:'), 2);
  refusedForm(seededResults(), BUILD, old, ['line 2: "checks:" is no field: write one "pass: <check>: <result>" or "fail: <check>: <result>" line per check']);
});

test('M-050.AC-02: a check line with no result is refused with the number of its entry', () => {
  const root = seededResults();
  refusedForm(root, BUILD, buildResult({ fail: 'npm run lint' }), ['fail, entry 1: is not "<check>: <result>"']);
  refusedForm(root, BUILD, buildResult({ pass: ['npm test: 6 passed', 'npm run test:unit'] }), ['pass, entry 2: is not "<check>: <result>"']);
  refusedForm(root, VERIFY, checkResult({ 'not run': 'npm run e2e', skipped: 'the visual check' }), ['not run, entry 1: is not "<check>: <result>"', 'skipped, entry 1: is not "<check>: <result>"']);
});

test('M-050.AC-02: a name of a check with 251 characters is refused, and one with 250 is saved', () => {
  const root = seededResults();
  const fail = (length: number) => checkResult({ fail: `${'x'.repeat(length)}: 2 errors`, result: 'fail' });
  refusedForm(root, VERIFY, fail(251), ['fail, entry 1: the name of the check has 251 characters, at most 250']);
  assert.equal(saved(root, VERIFY, fail(250)), 'saved: checker verify-1, failed: 1, open: 0, to ask: 0');
});

test('M-050.AC-02: a later: with no full AC ID or no task is refused with the number of its entry', () => {
  const root = seededResults();
  const problem = (n: number) => `later, entry ${n}: is not "<full AC ID>, <full AC ID>: <the task>"`;
  for (const value of ['the list tests are T-02', 'AC-03: the list is T-02', 'M-001.AC-03']) refusedForm(root, BUILD, buildResult({ later: value }), [problem(1)]);
  refusedForm(root, BUILD, buildResult({ later: '\n  - M-001.AC-03: the list is T-02\n  - M-001.AC-04' }), [problem(2)]);
});

test('M-050.AC-02: a commit with no hash at its start is refused', () => {
  const root = seededResults();
  const commit = workCommit(root);
  refusedForm(root, BUILD, buildResult({ commits: `\n  - ${commit} feat(cli): add the cart\n  - feat(cli): add the list` }), ['commits, entry 2: does not start with a commit hash']);
  refusedForm(root, TESTS, testsResult(commit, { commit: 'test(cli): add the AC tests' }), ['commit: does not start with a commit hash']);
  refusedForm(root, TESTS, testsResult(commit, { 'harness commit': 'build: add the test runner' }), ['harness commit: does not start with a commit hash']);
});

test('M-050.AC-02: a result: of a checker that is not pass or fail is refused, also "none"', () => {
  const root = seededResults();
  for (const value of ['ok', 'none']) refusedForm(root, VERIFY, checkResult({ result: value }), [`result: "${value}" is not pass or fail`]);
});

test('M-050.AC-02: a result: pass beside a fail: line is refused with the number of these lines', () => {
  const root = seededResults();
  refusedForm(root, VERIFY, checkResult({ fail: 'npm run lint: 2 errors' }), ['result: "pass" beside 1 fail line']);
  refusedForm(root, VERIFY, checkResult({ fail: ['npm run lint: 2 errors', 'npm run build: 1 error'] }), ['result: "pass" beside 2 fail lines']);
});

test('M-050.AC-02: a result: fail with no fail: and no not run: line is refused, also beside a skipped check', () => {
  const root = seededResults();
  refusedForm(root, VERIFY, checkResult({ result: 'fail' }), ['result: "fail" with no fail and no not run line']);
  refusedForm(root, VERIFY, checkResult({ skipped: 'the visual check: no UI', result: 'fail' }), ['result: "fail" with no fail and no not run line']);
});

test('M-050.AC-02: the problems of a result are all named in one refusal', () => {
  const root = seededResults();
  refusedForm(root, BUILD, buildResult({ fail: 'npm run lint', later: undefined, commits: 'feat(cli): add the cart' }), ['commits, entry 1: does not start with a commit hash', 'fail, entry 1: is not "<check>: <result>"', 'later: missing']);
  refusedForm(root, TESTS, `Done.\n${testsResult(workCommit(root), { tests: undefined })}`, ['line 1: belongs to no field', 'tests: missing']);
  refusedForm(root, VERIFY, checkResult({ pass: 'npm test', result: 'ok' }), ['pass, entry 1: is not "<check>: <result>"', 'result: "ok" is not pass or fail']);
});
