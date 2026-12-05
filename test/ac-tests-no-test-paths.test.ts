import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WS_BRANCH, WS_REPORT, WS_SPEC, clientCommit, commitAll, project, read, run, runClient, sh, workspaceUnit, write, wsReport, type RunResult } from './helpers.ts';

// Q-021 D-06: with no glob under ## Test paths that covers the repo of the commit, --ac-tests refuses
// with rule ac-tests, names --commit <sha>, and also tells the user to add the test location under
// ## Test paths (for the client: a glob under the workspace path).

const Q = '.specstral/quick/Q-002-fix.md';

function refused(root: string, file: string, call: () => RunResult): string {
  const before = read(root, file);
  const result = call();
  assert.equal(result.status, 1, `expected a refusal: ${result.stdout}`);
  assert.match(result.stderr, /^ac-tests: [\s\S]* Next: /);
  assert.ok(result.stderr.includes('--commit <sha>'), result.stderr);
  assert.ok(result.stderr.includes('## Test paths'), result.stderr);
  assert.equal(read(root, file), before);
  assert.doesNotMatch(read(root, file), /ac_test_commits/);
  return result.stderr;
}

test('Q-021.AC-01: with an empty ## Test paths, --ac-tests refuses a HEAD that adds a test file with rule ac-tests, names --commit <sha> and ## Test paths, and records nothing', () => {
  const root = project();
  write(root, '.specstral/testing.md', '# Testing\n\n## Test paths\n');
  write(root, Q, '---\nid: Q-002\ntitle: fix\ntype: feature\nrigor: lean\nstatus: planned\n---\n\n## Spec\n\nFix the footer.\n\n### Acceptance criteria\n\n- AC-01: The footer shows the year, when a page loads.\n');
  commitAll(root, 'docs: add the footer fix');
  for (const args of [['Q-002', 'defined', '--approve'], ['Q-002', 'building']]) {
    const result = run(['set', ...args], root);
    assert.equal(result.status, 0, `${args.join(' ')}: ${result.stderr}`);
  }
  commitAll(root, 'docs: approve the footer fix');
  write(root, 'test/footer.test.js', '// Q-002.AC-01\n');
  commitAll(root, 'test: add the footer AC tests');
  refused(root, Q, () => run(['set', 'Q-002', 'building', '--ac-tests'], root));
});

test('Q-021.AC-01: in workspace mode with only a root glob under ## Test paths, --ac-tests refuses a client HEAD that adds a test file with rule ac-tests, names --commit <sha> and ## Test paths, and records nothing', () => {
  const ws = workspaceUnit({ building: true });
  write(ws.root, '.specstral/testing.md', '# Testing\n\n## Test paths\n\n- `test/**/*.test.js`\n');
  commitAll(ws.root, 'docs: name the root test paths');
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  const tests = clientCommit(ws.client, { 'test/cart.test.js': "test('cart shows the total', () => {});\n" }, 'test: add the cart tests');
  write(ws.root, WS_REPORT, wsReport([`${tests}: test: add the cart tests`]));
  const stderr = refused(ws.root, WS_SPEC, () => runClient(['set', 'M-001', 'building', '--ac-tests'], ws.root, ws.client));
  assert.ok(stderr.includes('workspace/'), stderr);
});
