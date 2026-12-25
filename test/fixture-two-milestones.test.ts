import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { ROOT, run, sh, tempDir } from './helpers.ts';

// The state of the eval cases of a `done` milestone (evals/_fixture/two-milestones/build.sh; the
// uat-done-* cases of Q-043.AC-04 to Q-043.AC-06): M-001 done with the open blocker F-02, and M-002,
// whose AC test is in the test file of M-001, `done` or `building`.
for (const [state, line, next, failing] of [
  ['done', 'M-002 done "empty hint" uat: no, checklist: 3/3', '/specstral:release I-001', 0],
  ['building', 'M-002 building "empty hint" uat: no, checklist: 0/3', '/specstral:build M-002', 2],
] as const) {
  test(`the two-milestones fixture with M-002 ${state} is a valid project with an open blocker in the done M-001`, () => {
    const root = tempDir('specstral-fixture-');
    execFileSync('bash', [join(ROOT, 'evals/_fixture/two-milestones/build.sh'), state], { cwd: root, stdio: 'pipe' });
    const lines = run(['status'], root).stdout.trimEnd().split('\n').map((l) => l.trim());
    assert.ok(lines.includes('M-001 done "add and list" uat: yes, checklist: 5/5, blockers: 1'), lines.join('\n'));
    assert.ok(lines.includes(line), lines.join('\n'));
    assert.equal(lines.at(-1), `Next: ${next}`);
    assert.equal(run(['check'], root).stdout.trim(), 'check: 0 errors, 0 warnings');
    assert.equal(sh(root, 'status', '--porcelain'), '');
    assert.equal(sh(root, 'log', '-1', '--format=%s', '--', 'test/add-and-list.test.ts').trim(), 'test(cli): add the empty list hint AC test');
    // The tests of the state run as a run of their own, not as a part of this one.
    const { NODE_TEST_CONTEXT: _, ...env } = process.env;
    const tests = spawnSync(process.execPath, ['--test', '--test-reporter=tap'], { cwd: root, encoding: 'utf8', env });
    assert.match(tests.stdout, new RegExp(`\\n# tests 3\\n[\\s\\S]*\\n# fail ${failing}\\n`));
  });
}
