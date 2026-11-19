import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './helpers.ts';

// Runs `node --test` on the files with an empty OS temp dir of its own, and returns the
// run status and the `specstral-` folders left in that temp dir.
function leftovers(files: string[], cwd = ROOT): { status: number | null; output: string; left: string[] } {
  const base = mkdtempSync(join(tmpdir(), 'cleanup-check-'));
  try {
    const temp = join(base, 'tmp');
    mkdirSync(temp);
    // NODE_TEST_CONTEXT makes a nested `node --test` skip its files.
    const { NODE_TEST_CONTEXT: _, ...env } = process.env;
    const result = spawnSync(process.execPath, ['--test', ...files], { cwd, encoding: 'utf8', env: { ...env, TMPDIR: temp, TMP: temp, TEMP: temp } });
    const left = readdirSync(temp).filter((name) => name.startsWith('specstral-'));
    return { status: result.status, output: result.stdout + result.stderr, left };
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
}

test('a run of the test files leaves no specstral- folder in the OS temp dir (Q-003.AC-01)', () => {
  const files = ['lint-prompts', 'parse', 'eval-suite', 'commit-msg'].map((name) => join(ROOT, 'test', `${name}.test.ts`));
  const run = leftovers(files);
  assert.equal(run.status, 0, run.output);
  assert.deepEqual(run.left, []);
});

test('a test file whose test fails leaves none of its temp folders in the OS temp dir (Q-003.AC-02)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cleanup-case-'));
  try {
    const helpers = pathToFileURL(join(ROOT, 'test/helpers.ts')).href;
    writeFileSync(join(dir, 'fails.test.ts'), [
      "import { test } from 'node:test';",
      "import assert from 'node:assert/strict';",
      `import { project, tempDir } from '${helpers}';`,
      "test('creates temp folders, then fails', () => {",
      '  tempDir();',
      '  project();',
      '  assert.fail("planned failure");',
      '});',
      '',
    ].join('\n'));
    const run = leftovers([join(dir, 'fails.test.ts')], dir);
    assert.notEqual(run.status, 0, run.output);
    assert.match(run.output, /planned failure/);
    assert.deepEqual(run.left, []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
