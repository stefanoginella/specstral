import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { BUILD, RESULTS, TESTS, VERIFY, addResult, buildResult, checkResult, clientCommit, clientRepo, ignore, kind, listed, refusal, refusedForm, reviewProject, runClient, saved, sh, tempDir, testsResult, tree, workCommit, workspaceKey, write, type RunResult } from './helpers.ts';

// A commit of a result that is not in the history of the branch is refused, because the record and later commands
// cite it (M-050.AC-03, M-050 D-06, .specstral/architecture/worker-results.md ## Refusals).

const UNKNOWN = '0123456789abcdef0123456789abcdef01234567';
const OTHER = { step: 'build-0', text: buildResult() };

// The result is refused for these commits, and the results folder, which holds an earlier result, is unchanged.
function refusedCommits(root: string, args: string[], input: string, head: string, problems: string[], add: (root: string, args: string[], input: string) => RunResult = addResult): void {
  if (!existsSync(join(root, RESULTS))) saved(root, ['M-001', OTHER.step, 'implementer'], OTHER.text);
  const before = tree(join(root, RESULTS));
  const found = refusal(add(root, args, input));
  assert.equal(found.head, `result-commit: ${head}, nothing saved:`);
  assert.deepEqual(found.problems, problems);
  assert.match(found.next, /\S/);
  assert.deepEqual(tree(join(root, RESULTS)), before, 'the results folder changed');
}

const HERE = 'not in the history of i-001-shop';
const commitsOf = (...hashes: string[]) => buildResult({ commits: hashes.map((hash) => `\n  - ${hash} feat(cli): add the cart`).join('') });

// A commit of another branch, which the project has.
function elsewhere(dir: string, file = 'src/other.ts'): string {
  const branch = sh(dir, 'rev-parse', '--abbrev-ref', 'HEAD').trim();
  sh(dir, 'switch', '-q', '-c', 'other');
  const commit = workCommit(dir, 'feat: add another part', file);
  sh(dir, 'switch', '-q', branch);
  return commit;
}

test('M-050.AC-03: a commit that the project does not have is refused, and named with its field as the agent wrote it', () => {
  const root = reviewProject();
  refusedCommits(root, BUILD, commitsOf(UNKNOWN), `1 commit ${HERE}`, [`commits: ${UNKNOWN}`]);
  refusedCommits(root, BUILD, commitsOf(UNKNOWN.slice(0, 8)), `1 commit ${HERE}`, [`commits: ${UNKNOWN.slice(0, 8)}`]);
  refusedCommits(root, TESTS, testsResult(UNKNOWN), `1 commit ${HERE}`, [`commit: ${UNKNOWN}`]);
});

test('M-050.AC-03: a commit of another branch is refused, and only the wrong commits of a result are named', () => {
  const root = reviewProject();
  const other = elsewhere(root);
  const right = workCommit(root);
  refusedCommits(root, BUILD, commitsOf(right, other.slice(0, 10)), `1 commit ${HERE}`, [`commits: ${other.slice(0, 10)}`]);
  refusedCommits(root, BUILD, commitsOf(other, right, UNKNOWN), `2 commits ${HERE}`, [`commits: ${other}`, `commits: ${UNKNOWN}`]);
});

test('M-050.AC-03: the harness commit of a test writer is checked as its AC-test commit is', () => {
  const root = reviewProject();
  const other = elsewhere(root);
  const harness = workCommit(root, 'build: add the test runner', 'package.json');
  const tests = workCommit(root, 'test(cli): add the AC tests', 'test/cart.test.ts');
  refusedCommits(root, TESTS, testsResult(tests, { 'harness commit': `${other} build: add the test runner` }), `1 commit ${HERE}`, [`harness commit: ${other}`]);
  refusedCommits(root, TESTS, testsResult(UNKNOWN, { 'harness commit': `${other} build: add the test runner` }), `2 commits ${HERE}`, [`commit: ${UNKNOWN}`, `harness commit: ${other}`]);
  assert.equal(saved(root, TESTS, testsResult(tests, { 'harness commit': `${harness} build: add the test runner` })), 'saved: test-writer tests-1, failed: 0, open: 0, to ask: 0');
});

test('M-050.AC-03: a short and a full hash of a commit of the branch are saved, also of an older commit, and so is a result with no commit', () => {
  const root = reviewProject();
  const older = workCommit(root);
  const last = workCommit(root, 'fix(cli): count an empty cart');
  const line = (n: number) => `saved: implementer build-${n}, failed: 0, open: 0, to ask: 0`;
  assert.equal(saved(root, BUILD, commitsOf(older.slice(0, 8), last)), line(1));
  assert.equal(saved(root, ['M-001', 'build-2', 'implementer'], buildResult()), line(2));
});

test('M-050.AC-03: the hash of an object that is no commit is refused', () => {
  const root = reviewProject();
  const folder = sh(root, 'rev-parse', 'HEAD^{tree}').trim();
  refusedCommits(root, BUILD, commitsOf(folder), `1 commit ${HERE}`, [`commits: ${folder}`]);
});

test('M-050.AC-03: with no branch checked out, the history of HEAD counts', () => {
  const root = reviewProject();
  const other = elsewhere(root);
  const right = workCommit(root);
  sh(root, 'switch', '-q', '--detach');
  refusedCommits(root, BUILD, commitsOf(other), '1 commit not in the history of HEAD', [`commits: ${other}`]);
  saved(root, BUILD, commitsOf(right));
});

test('M-050.AC-03: a wrong form is refused before a wrong commit, and a commit in the evidence of a checker is not checked', () => {
  const root = reviewProject();
  refusedForm(root, BUILD, commitsOf(UNKNOWN).replace('later: none\n', ''), ['later: missing']);
  assert.equal(saved(root, VERIFY, checkResult({ pass: `AC-test commit ${UNKNOWN} red: npm test: 3 failing` })), 'saved: checker verify-1, failed: 0, open: 0, to ask: 0');
});

// A project in workspace mode, whose client repo is on feat/list with one commit of its own.
function workspace(): { root: string; client: string; commit: string } {
  const root = reviewProject();
  workspaceKey(root, 'workspace/');
  ignore(root, '/workspace/');
  const client = join(root, 'workspace');
  clientRepo(client);
  sh(client, 'switch', '-q', '-c', 'feat/list');
  return { root, client, commit: clientCommit(client, { 'src/list.ts': 'export const list = [];\n' }, 'feat: add the list') };
}
const BOTH = `${HERE} or of the client branch feat/list`;

test('M-050.AC-03: in workspace mode, a commit of the client branch and one of the root branch are saved, and the client repo is unchanged', () => {
  const { root, client, commit } = workspace();
  const add = (root: string, args: string[], input: string) => runClient(['result', 'add', ...args], root, client, {}, input);
  assert.deepEqual(add(root, BUILD, commitsOf(commit, workCommit(root))), { status: 0, stdout: 'saved: implementer build-1, failed: 0, open: 0, to ask: 0\n', stderr: '' });
  assert.equal(kind(listed(root, 'build-1'), 'commit').length, 2);
  const other = elsewhere(client);
  refusedCommits(root, BUILD, commitsOf(commit, other), `1 commit ${BOTH}`, [`commits: ${other}`], add);
  refusedCommits(root, TESTS, testsResult(UNKNOWN), `1 commit ${BOTH}`, [`commit: ${UNKNOWN}`], add);
});

// Git loads an object that a partial clone does not have from its remote, and starts the program that the config of
// the repo names for it.
test('M-050.AC-03: in workspace mode, the check of an unknown commit starts no program of the git config of the client repo', () => {
  const { root, client } = workspace();
  const outside = tempDir();
  const [origin, script, marker] = [join(outside, 'origin'), join(outside, 'run.sh'), join(outside, 'ran')];
  clientRepo(origin);
  write(outside, 'run.sh', `#!/bin/sh\ntouch '${marker}'\nexit 1\n`);
  chmodSync(script, 0o755);
  for (const [key, value] of [['core.repositoryformatversion', '1'], ['extensions.partialClone', 'origin'], ['remote.origin.url', origin], ['remote.origin.promisor', 'true'], ['remote.origin.uploadpack', script], ['core.fsmonitor', script]] as const) sh(client, 'config', key, value);
  refusedCommits(root, BUILD, commitsOf(UNKNOWN), `1 commit ${BOTH}`, [`commits: ${UNKNOWN}`]);
  assert.equal(existsSync(marker), false, 'a program of the client config ran');
});
