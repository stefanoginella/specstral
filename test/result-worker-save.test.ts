import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BUILD, ROOT, TESTS, VERIFY, addResult, buildResult, checkResult, kind, listed, reviewProject, reviewQuick, saved, testsResult, workCommit } from './helpers.ts';

// `specstral result add <ID> <step> <test-writer|implementer|checker>` saves the result of one agent run and prints
// one line (M-050.AC-01, .specstral/architecture/worker-results.md ## Verb, ## Forms).

test('M-050.AC-01: the line of a test writer counts its open ACs, and no failed check', () => {
  const root = reviewProject();
  const commit = workCommit(root, 'test(cli): add the AC tests of the cart', 'test/cart.test.ts');
  assert.equal(saved(root, TESTS, testsResult(commit)), 'saved: test-writer tests-1, failed: 0, open: 0, to ask: 0');
  assert.equal(saved(root, ['M-001', 'tests-2', 'test-writer'], testsResult(commit, { open: 'AC-02: no test can check that the page looks calm' })), 'saved: test-writer tests-2, failed: 0, open: 1, to ask: 0');
});

test('M-050.AC-01: the line of an implementer counts the failed checks, the open items, and the wrong AC tests, major HOW choices, and live writes together', () => {
  const root = reviewProject();
  const result = buildResult({
    commits: `\n  - ${workCommit(root)} feat(cli): add the cart`,
    pass: ['npm test: 6 passed', 'npm run build: clean'],
    fail: 'npm run lint: 2 errors in src/cart.ts',
    'wrong AC tests': 'test/cart.test.ts, "the cart is empty": the spec asks for a zero',
    'major HOW choices': 'a lock file or a retry for two writers at once',
    'live writes': ['pubhost deploy web --site bookmarks', 'pubhost domains add bookmarks links.example.com'],
    open: '\n  - AC-02: the cart shows no zero\n  - AC-03: waits on the live write',
  });
  assert.equal(saved(root, BUILD, result), 'saved: implementer build-1, failed: 1, open: 2, to ask: 4');
});

test('M-050.AC-01: the line of a checker counts its failed checks, and not the ones that did not run or were skipped', () => {
  const root = reviewProject();
  assert.equal(saved(root, VERIFY, checkResult()), 'saved: checker verify-1, failed: 0, open: 0, to ask: 0');
  const failed = checkResult({ fail: ['npm run lint: 2 errors', 'DoD "README documents each command": no `list` section'], 'not run': 'npm run e2e: no browser here', skipped: 'the visual check: no UI', result: 'fail' });
  assert.equal(saved(root, ['M-001', 'verify-2', 'checker'], failed), 'saved: checker verify-2, failed: 2, open: 0, to ask: 0');
});

test('M-050.AC-01: "none" is a value of each field of an implementer but the checks, and counts nothing', () => {
  assert.equal(saved(reviewProject(), BUILD, buildResult({ 'not run': 'none', fail: 'none' })), 'saved: implementer build-1, failed: 0, open: 0, to ask: 0');
});

test('M-050.AC-01: a check that did not run is enough for a result of an implementer and of a checker with no other check', () => {
  const root = reviewProject();
  const only = { pass: undefined, 'not run': 'npm test: node is missing' };
  assert.equal(saved(root, BUILD, buildResult(only)), 'saved: implementer build-1, failed: 0, open: 0, to ask: 0');
  assert.equal(saved(root, VERIFY, checkResult({ ...only, result: 'fail' })), 'saved: checker verify-1, failed: 0, open: 0, to ask: 0');
});

test('M-050.AC-01: a skipped check is enough for a result of a checker with no other check', () => {
  const root = reviewProject();
  assert.equal(saved(root, VERIFY, checkResult({ pass: undefined, skipped: 'the deploy of the site: the session runs it' })), 'saved: checker verify-1, failed: 0, open: 0, to ask: 0');
  assert.deepEqual(kind(listed(root, 'verify-1'), 'skipped'), ['skipped: the deploy of the site | the session runs it']);
});

test('M-050.AC-01: wrapped lines, Windows line ends, blank lines, and one code fence around the result are no problem, and a wrapped text is joined', () => {
  const root = reviewProject();
  const text = buildResult({ fail: 'npm run lint: 2 errors\n    in src/cart.ts\n    and 1 in src/store.ts', open: '\n  - AC-02: the cart shows\n    no zero' }).replace('later:', '\n\nlater:');
  assert.equal(saved(root, BUILD, `\`\`\`text\r\n${text.replaceAll('\n', '\r\n')}\`\`\`\r\n`), 'saved: implementer build-1, failed: 1, open: 1, to ask: 0');
  const lines = listed(root, 'build-1');
  assert.deepEqual(kind(lines, 'fail'), ['fail: npm run lint | 2 errors in src/cart.ts and 1 in src/store.ts']);
  assert.deepEqual(kind(lines, 'open'), ['open: AC-02: the cart shows no zero']);
});

test('M-050.AC-01: a check is split at its first colon with a space after it, so a colon in its name stays', () => {
  const root = reviewProject();
  saved(root, VERIFY, checkResult({ fail: 'npm run test:unit: 1 failing: the total is NaN', result: 'fail' }));
  assert.deepEqual(kind(listed(root, 'verify-1'), 'fail'), ['fail: npm run test:unit | 1 failing: the total is NaN']);
});

test('M-050.AC-01: a line with a field name is that field, also when it is indented or has a dash before it, so no failed check becomes a part of another one', () => {
  const root = reviewProject();
  const text = buildResult({ fail: 'npm run lint: 2 errors\n    fail: npm run build: 1 error' }).replace('later:', '- fail: npm run types: 4 errors\nlater:');
  assert.equal(saved(root, BUILD, text), 'saved: implementer build-1, failed: 3, open: 0, to ask: 0');
  assert.deepEqual(kind(listed(root, 'build-1'), 'fail'), ['fail: npm run lint | 2 errors', 'fail: npm run build | 1 error', 'fail: npm run types | 4 errors']);
});

test('M-050.AC-01: dash lines below a text that starts beside the field name are parts of that one entry, and dash lines below the name alone are one entry each', () => {
  const root = reviewProject();
  const options = 'two writers at once:\n  - a lock file: it can stay after a crash\n  - a retry: it can lose a write';
  assert.equal(saved(root, BUILD, buildResult({ 'major HOW choices': options })), 'saved: implementer build-1, failed: 0, open: 0, to ask: 1');
  const [line = '', ...more] = kind(listed(root, 'build-1'), 'major HOW choice');
  assert.deepEqual(more, []);
  assert.match(line, /^major HOW choice: two writers at once: .*a lock file: it can stay after a crash.*a retry: it can lose a write$/);
  assert.equal(saved(root, ['M-001', 'build-2', 'implementer'], buildResult({ 'major HOW choices': '\n  - how two writers wait\n  - how a date is saved' })), 'saved: implementer build-2, failed: 0, open: 0, to ask: 2');
});

test('M-050.AC-01: the result of a quick is saved under the ID of the quick', () => {
  const root = reviewProject();
  reviewQuick(root);
  assert.equal(saved(root, ['Q-001', 'fix-1', 'implementer'], buildResult({ open: 'F-02: no fix found' })), 'saved: implementer fix-1, failed: 0, open: 1, to ask: 0');
  assert.deepEqual(kind(listed(root, 'fix-1', 'Q-001'), 'open'), ['open: F-02: no fix found']);
});

// The example of the ## Return section of an agent file, which the agent fills in.
function example(agent: string): string {
  const section = readFileSync(join(ROOT, `plugin/agents/${agent}.md`), 'utf8').split('\n## Return\n')[1] ?? '';
  const text = /\n```\n([\s\S]*?\n)```\n/.exec(section)?.[1];
  assert.ok(text, `${agent}.md ## Return has no example`);
  return text;
}
const count = (text: string, field: string) => text.split('\n').filter((l) => l.startsWith(`${field}: `)).length;

test('M-050.AC-01: the example of ## Return of each of the three agent files is a result that the command saves', () => {
  const root = reviewProject();
  const commit = workCommit(root);
  assert.equal(saved(root, TESTS, example('test-writer').replace(/^commit: \w+/m, `commit: ${commit}`)), 'saved: test-writer tests-1, failed: 0, open: 0, to ask: 0');
  const build = example('implementer').replace(/^( +- )[0-9a-f]{8} /m, `$1${commit} `);
  assert.ok(build.includes(commit), build);
  assert.equal(saved(root, BUILD, build), `saved: implementer build-1, failed: ${count(build, 'fail')}, open: 0, to ask: 0`);
  assert.equal(saved(root, VERIFY, example('checker')), 'saved: checker verify-1, failed: 1, open: 0, to ask: 0');
});

test('M-050.AC-01: an argument after the agent, and --checks, are usage errors of each of the three agents, and save nothing', () => {
  const root = reviewProject();
  for (const [args, text] of [[TESTS, testsResult(workCommit(root))], [BUILD, buildResult()], [VERIFY, checkResult()]] as const) {
    for (const extra of [['combined'], ['--checks', 'F-01']]) {
      const result = addResult(root, [...args, ...extra], text);
      assert.equal(result.status, 2, result.stderr);
      assert.equal(result.stdout, '');
      assert.match(result.stderr, /^usage: /);
    }
    saved(root, [...args], text);
    assert.equal(kind(listed(root, args[1]!), 'agent').length, 1);
  }
});
