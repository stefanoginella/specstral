import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, sh, tempDir, write } from './helpers.ts';
import { graders } from '../scripts/check-evals.ts';

// The no-id-in-file-name grader, tried on the real git index of each scaffolded case. The index holds
// the paths of the last commit between binary fields, so a sample string would not prove the pattern.
const CASES = ['uat-bug', 'quick-small-fix', 'build-lean', 'review-lean-plausible'];

const BAD = ['test/F-01.repro.test.ts', 'test/f03-empty-file.test.ts', 'test/empty-file-f-03.test.ts', 'test/M-001/add.test.ts', 'test/m-001-add-and-list.test.ts', 'test/Q-001-empty-list.test.ts', 'src/q-001-store.ts'];
const GOOD = ['test/empty-data-file.repro.test.ts', 'test/ac-list-order.test.ts', 'test/form-2026.test.ts', 'src/list-empty.ts'];

function pattern(caseName: string, name: string, match?: string): RegExp {
  const it = graders(readFileSync(join(ROOT, 'evals', caseName, 'case.yaml'), 'utf8')).get(name);
  assert.ok(it, `${caseName} has no ${name} grader`);
  assert.equal(it.get('type'), 'regex');
  assert.equal(it.get('match'), match);
  assert.equal(it.get('target'), '{ source: file, path: .git/index }');
  return new RegExp(it.get('pattern') ?? '');
}

for (const name of CASES) {
  test(`Q-038.AC-01: no-id-in-file-name of ${name} fails on a committed test or code file with a unit or finding ID in its name, and on no other file`, () => {
    const withId = pattern(name, 'no-id-in-file-name', 'not_contains');
    const root = tempDir('specstral-naming-');
    execFileSync('bash', [join(ROOT, 'evals', name, 'scaffold.sh')], { cwd: root, stdio: 'pipe' });
    const index = () => readFileSync(join(root, '.git/index'), 'utf8');
    // The state itself holds .specstral/ paths with IDs, which stay allowed.
    assert.match(index(), /\.specstral\/[^\0]*[MQ]-\d{3}|\.specstral\/[^\0]*I-\d{3}/);
    assert.doesNotMatch(index(), withId);
    for (const path of GOOD) write(root, path, '// sample\n');
    sh(root, 'add', '--', ...GOOD);
    assert.doesNotMatch(index(), withId);
    // The positive grader proves that the index was read.
    assert.match(index(), pattern(name, name === 'uat-bug' ? 'repro-test-file' : 'test-file-in-index'));
    for (const path of BAD) {
      write(root, path, '// sample\n');
      sh(root, 'add', '--', path);
      assert.match(index(), withId, path);
      sh(root, 'rm', '-q', '-f', '--', path);
      assert.doesNotMatch(index(), withId, `after the delete of ${path}`);
    }
  });
}
