import { test } from 'node:test';
import assert from 'node:assert/strict';
import { commitAll, project, read, run, sh, write } from './helpers.ts';

// Q-092 D-07 (F-01, F-03): --ac-tests refuses a commit that ac_test_commits already holds, so an old
// AC-test commit re-recorded under a new approval cannot let `done` pass without new AC tests.

const Q = '.specstral/quick/Q-002-fix.md';
const AC = '- AC-01: The footer shows the year, when a page loads.';

function ok(root: string, ...args: string[]): void {
  const result = run(['set', ...args], root);
  assert.equal(result.status, 0, `${args.join(' ')}: ${result.stderr}`);
}

test('Q-092.AC-02: --ac-tests --commit refuses an AC-test commit that ac_test_commits already holds, after an amendment, and done stays refused', () => {
  const root = project();
  write(root, '.specstral/testing.md', '# Testing\n\n## Test paths\n\n- `test/**/*.test.js`\n');
  write(root, Q, `---\nid: Q-002\ntitle: fix\ntype: feature\nrigor: lean\nstatus: planned\n---\n\n## Spec\n\nFix the footer.\n\n### Acceptance criteria\n\n${AC}\n\n## Checklist\n\n- [ ] AC-01\n`);
  commitAll(root, 'docs: add the footer fix');
  ok(root, 'Q-002', 'defined', '--approve');
  ok(root, 'Q-002', 'building');
  commitAll(root, 'docs: approve the footer fix');

  write(root, 'test/footer.test.js', '// Q-002.AC-01\n');
  commitAll(root, 'test: add the footer AC tests');
  const first = sh(root, 'rev-parse', 'HEAD').trim();
  ok(root, 'Q-002', 'building', '--ac-tests');
  commitAll(root, 'docs: record the AC-test commit');
  write(root, 'src/footer.js', 'export const year = 2026;\n');
  commitAll(root, 'feat: show the year');

  write(root, Q, read(root, Q).replace(AC, '- AC-01: The footer shows the year and the name, when a page loads.'));
  commitAll(root, 'docs: amend the footer AC');
  ok(root, 'Q-002', 'defined', '--approve');
  ok(root, 'Q-002', 'building');
  commitAll(root, 'docs: approve the amendment');

  const before = read(root, Q);
  const reuse = run(['set', 'Q-002', 'building', '--ac-tests', '--commit', first], root);
  assert.equal(reuse.status, 1, `expected a refusal: ${reuse.stdout}`);
  assert.match(reuse.stderr, /^ac-tests: [\s\S]* Next: /);
  assert.equal(read(root, Q), before);

  write(root, Q, read(root, Q).replace('- [ ] AC-01', '- [x] AC-01'));
  const done = run(['set', 'Q-002', 'done'], root);
  assert.equal(done.status, 1, `expected a refusal: ${done.stdout}`);
  assert.match(done.stderr, /^ac-tests: /);
});
