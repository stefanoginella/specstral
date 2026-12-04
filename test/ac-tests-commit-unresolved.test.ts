import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { commitAll, project, read, run, write } from './helpers.ts';

// Q-092 D-02: a --commit value that names no commit is refused, and never reaches git as an option.

const Q = '.specstral/quick/Q-002-fix.md';

test('Q-092.AC-02: --ac-tests --commit refuses and records nothing when the value names no commit', () => {
  const root = project();
  write(root, '.specstral/testing.md', '# Testing\n\n## Test paths\n\n- `test/**/*.test.js`\n');
  write(root, Q, '---\nid: Q-002\ntitle: fix\ntype: feature\nrigor: lean\nstatus: planned\n---\n\n## Spec\n\nFix the footer.\n\n### Acceptance criteria\n\n- AC-01: The footer shows the year, when a page loads.\n');
  commitAll(root, 'docs: add the footer fix');
  for (const args of [['Q-002', 'defined', '--approve'], ['Q-002', 'building']]) {
    const result = run(['set', ...args], root);
    assert.equal(result.status, 0, `${args.join(' ')}: ${result.stderr}`);
  }
  write(root, 'test/footer.test.js', '// Q-002.AC-01\n');
  commitAll(root, 'test: add the footer AC tests');
  for (const value of ['0123456789abcdef0123456789abcdef01234567', 'no-such-ref', '', '--output=out.txt', '-h']) {
    const before = read(root, Q);
    const result = run(['set', 'Q-002', 'building', '--ac-tests', `--commit=${value}`], root);
    assert.equal(result.status, 1, `${value}: expected a refusal: ${result.stdout}`);
    assert.match(result.stderr, /^ac-tests: --commit "[^"]*" names no commit\. Next: /, value);
    assert.equal(read(root, Q), before, value);
    assert.equal(existsSync(join(root, 'out.txt')), false, value);
  }
});
