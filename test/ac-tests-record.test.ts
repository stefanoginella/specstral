import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WS_BRANCH, WS_REPORT, WS_SPEC, clientCommit, commitAll, project, read, run, runClient, sh, workspaceUnit, write, wsReport, type RunResult } from './helpers.ts';

// Q-092: `set <ID> building --ac-tests` records only a commit that the tamper check accepts as an
// AC-test commit (one plain commit of test files only), and `--commit <sha>` names that commit when
// HEAD is not it (Q-092 D-01, D-02).

const Q = '.specstral/quick/Q-002-fix.md';
const PATHS = '# Testing\n\n## Test paths\n\n- `test/**/*.test.js`\n';
const TEST_FILE = 'test/footer.test.js';
const AC_TEST = '// Q-002.AC-01\n';

// A project with the feature quick Q-002 approved and building, all committed.
function building(): string {
  const root = project();
  write(root, '.specstral/testing.md', PATHS);
  write(root, Q, '---\nid: Q-002\ntitle: fix\ntype: feature\nrigor: lean\nstatus: planned\n---\n\n## Spec\n\nFix the footer.\n\n### Acceptance criteria\n\n- AC-01: The footer shows the year, when a page loads.\n\n## Checklist\n\n- [ ] AC-01\n');
  commitAll(root, 'docs: add the footer fix');
  for (const args of [['Q-002', 'defined', '--approve'], ['Q-002', 'building']]) {
    const result = set(root, ...args);
    assert.equal(result.status, 0, `${args.join(' ')}: ${result.stderr}`);
  }
  commitAll(root, 'docs: approve the footer fix');
  return root;
}

function set(root: string, ...args: string[]): RunResult {
  return run(['set', ...args], root);
}

// Writes the files, commits them, and returns the commit.
function commit(root: string, files: Record<string, string>, message: string): string {
  for (const [path, content] of Object.entries(files)) write(root, path, content);
  commitAll(root, message);
  return sh(root, 'rev-parse', 'HEAD').trim();
}

function hash12(text: string): string {
  return /\nspec_hash: ([0-9a-f]{12})/.exec(text)?.[1] ?? '';
}

// The call is refused with rule ac-tests, and the unit file is byte for byte as before: nothing is
// recorded, the status included.
function refusedNothingRecorded(root: string, file: string, args: string[], call = set): string {
  const before = read(root, file);
  const result = call(root, ...args);
  assert.equal(result.status, 1, `expected a refusal: ${result.stdout}`);
  assert.match(result.stderr, /^ac-tests: [\s\S]* Next: /);
  assert.equal(read(root, file), before);
  assert.doesNotMatch(read(root, file), /ac_test_commits/);
  return result.stderr;
}

// The call records the commit: the output line with its first 12 chars, and the one
// `<commit> <hash12>` item of ac_test_commits by its full SHA.
function recorded(result: RunResult, root: string, file: string, id: string, sha: string): void {
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout.trim(), `${id}: building → building (AC-test commit ${sha.slice(0, 12)})`);
  const text = read(root, file);
  assert.match(text, new RegExp(`\\nac_test_commits:\\n  - ${sha} ${hash12(text)}\\n(?!  - )`));
}

test('Q-092.AC-01: --ac-tests refuses a HEAD that touches no test file (a docs commit on top of the AC-test commit), records nothing, and names --commit <sha>', () => {
  const root = building();
  commit(root, { [TEST_FILE]: AC_TEST }, 'test: add the footer AC tests');
  commit(root, { 'docs/footer.md': '# Footer\n' }, 'docs: describe the footer');
  const stderr = refusedNothingRecorded(root, Q, ['Q-002', 'building', '--ac-tests']);
  assert.ok(stderr.includes('--commit <sha>'), stderr);
});

test('Q-092.AC-01: --ac-tests refuses a HEAD that touches a test file and a file outside the test paths, records nothing, and names --commit <sha>', () => {
  const root = building();
  commit(root, { [TEST_FILE]: AC_TEST, 'src/footer.js': 'export const year = 2026;\n' }, 'test: add the footer AC tests');
  const stderr = refusedNothingRecorded(root, Q, ['Q-002', 'building', '--ac-tests']);
  assert.ok(stderr.includes('--commit <sha>'), stderr);
});

test('Q-092.AC-01: --ac-tests refuses a merge HEAD, also one that brings only test files, records nothing, and names --commit <sha>', () => {
  const root = building();
  sh(root, 'switch', '-q', '-c', 'side');
  commit(root, { [TEST_FILE]: AC_TEST }, 'test: add the footer AC tests');
  sh(root, 'switch', '-q', 'main');
  sh(root, 'merge', '-q', '--no-ff', '-m', 'test: merge the footer AC tests', 'side');
  assert.equal(sh(root, 'rev-list', '--parents', '-n', '1', 'HEAD').trim().split(' ').length, 3, 'HEAD is a merge');
  const stderr = refusedNothingRecorded(root, Q, ['Q-002', 'building', '--ac-tests']);
  assert.ok(stderr.includes('--commit <sha>'), stderr);
});

test('Q-092.AC-01: --ac-tests still records a HEAD that is one plain commit of test files only', () => {
  const root = building();
  const sha = commit(root, { [TEST_FILE]: AC_TEST }, 'test: add the footer AC tests');
  recorded(set(root, 'Q-002', 'building', '--ac-tests'), root, Q, 'Q-002', sha);
});

test('Q-092.AC-01: in workspace mode --ac-tests refuses a client HEAD that touches no client test file, records nothing, and names --commit <sha>', () => {
  const ws = workspaceUnit({ building: true });
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  const tests = clientCommit(ws.client, { 'test/cart.test.js': "test('cart shows the total', () => {});\n" }, 'test: add the cart tests');
  const docs = clientCommit(ws.client, { 'README.md': '# Cart\n' }, 'docs: describe the cart');
  write(ws.root, WS_REPORT, wsReport([`${tests}: test: add the cart tests`, `${docs}: docs: describe the cart`]));
  const stderr = refusedNothingRecorded(ws.root, WS_SPEC, ['M-001', 'building', '--ac-tests'], (root, ...args) => runClient(['set', ...args], root, ws.client));
  assert.ok(stderr.includes('--commit <sha>'), stderr);
});

test('Q-092.AC-02: --ac-tests --commit records the named test-only commit in the history of HEAD, under a docs commit', () => {
  const root = building();
  const sha = commit(root, { [TEST_FILE]: AC_TEST }, 'test: add the footer AC tests');
  commit(root, { 'docs/footer.md': '# Footer\n' }, 'docs: describe the footer');
  recorded(set(root, 'Q-002', 'building', '--ac-tests', '--commit', sha), root, Q, 'Q-002', sha);
});

test('Q-092.AC-02: --ac-tests --commit refuses and records nothing when the named commit touches no test file, touches a file outside the test paths, or is a merge', () => {
  const root = building();
  const tests = commit(root, { [TEST_FILE]: AC_TEST }, 'test: add the footer AC tests');
  const mixed = commit(root, { 'test/year.test.js': '// Q-002.AC-01 year\n', 'src/footer.js': 'export const year = 2026;\n' }, 'test: add the year AC test');
  sh(root, 'switch', '-q', '-c', 'side');
  commit(root, { 'test/page.test.js': '// Q-002.AC-01 page\n' }, 'test: add the page AC test');
  sh(root, 'switch', '-q', 'main');
  sh(root, 'merge', '-q', '--no-ff', '-m', 'test: merge the page AC test', 'side');
  const merge = sh(root, 'rev-parse', 'HEAD').trim();
  const docs = commit(root, { 'docs/footer.md': '# Footer\n' }, 'docs: describe the footer');
  for (const named of [docs, mixed, merge]) refusedNothingRecorded(root, Q, ['Q-002', 'building', '--ac-tests', '--commit', named]);
  recorded(set(root, 'Q-002', 'building', '--ac-tests', '--commit', tests), root, Q, 'Q-002', tests);
});

test('Q-092.AC-02: --ac-tests --commit refuses and records nothing when the named test-only commit is not in the history of HEAD', () => {
  const root = building();
  sh(root, 'switch', '-q', '-c', 'other');
  const other = commit(root, { [TEST_FILE]: AC_TEST }, 'test: add the footer AC tests');
  sh(root, 'switch', '-q', 'main');
  commit(root, { 'docs/footer.md': '# Footer\n' }, 'docs: describe the footer');
  refusedNothingRecorded(root, Q, ['Q-002', 'building', '--ac-tests', '--commit', other]);
});

test('Q-092.AC-02: --commit without --ac-tests is a usage error that names --ac-tests', () => {
  const root = building();
  const sha = commit(root, { [TEST_FILE]: AC_TEST }, 'test: add the footer AC tests');
  const before = read(root, Q);
  const result = set(root, 'Q-002', 'building', '--commit', sha);
  assert.equal(result.status, 2, `expected a usage error: ${result.stdout}`);
  assert.match(result.stderr, /^usage: .*--ac-tests/);
  assert.equal(read(root, Q), before);
});

test('Q-092.AC-02: in workspace mode --ac-tests --commit records the named client commit in the history of the client branch, and refuses one on another client branch', () => {
  const ws = workspaceUnit({ building: true });
  sh(ws.client, 'switch', '-q', '-c', 'fix/other');
  const elsewhere = clientCommit(ws.client, { 'test/other.test.js': "test('other', () => {});\n" }, 'test: add the other tests');
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH, 'main');
  const tests = clientCommit(ws.client, { 'test/cart.test.js': "test('cart shows the total', () => {});\n" }, 'test: add the cart tests');
  const docs = clientCommit(ws.client, { 'README.md': '# Cart\n' }, 'docs: describe the cart');
  write(ws.root, WS_REPORT, wsReport([`${tests}: test: add the cart tests`, `${docs}: docs: describe the cart`]));
  const inClient = (root: string, ...args: string[]) => runClient(['set', ...args], root, ws.client);
  refusedNothingRecorded(ws.root, WS_SPEC, ['M-001', 'building', '--ac-tests', '--commit', elsewhere], inClient);
  recorded(inClient(ws.root, 'M-001', 'building', '--ac-tests', '--commit', tests), ws.root, WS_SPEC, 'M-001', tests);
});
