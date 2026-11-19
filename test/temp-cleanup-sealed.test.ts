import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './helpers.ts';

// Makes each folder under dir writable again, so that this test can remove what a broken
// cleanup left.
function unseal(dir: string): void {
  chmodSync(dir, 0o700);
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) unseal(path);
  }
}

test('a failing test file removes its temp folders, also one with folders sealed at mode 000', () => {
  const base = mkdtempSync(join(tmpdir(), 'cleanup-sealed-'));
  try {
    const temp = join(base, 'tmp');
    mkdirSync(temp);
    const helpers = pathToFileURL(join(ROOT, 'test/helpers.ts')).href;
    writeFileSync(join(base, 'sealed.test.ts'), [
      "import { test } from 'node:test';",
      "import assert from 'node:assert/strict';",
      "import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';",
      "import { join } from 'node:path';",
      `import { tempDir } from '${helpers}';`,
      "test('seals a temp folder, then fails', () => {",
      '  const sealed = tempDir();',
      "  mkdirSync(join(sealed, 'home', 'deep'), { recursive: true });",
      "  writeFileSync(join(sealed, 'home', 'deep', 'f'), 'x');",
      "  chmodSync(join(sealed, 'home', 'deep'), 0o000);",
      "  chmodSync(join(sealed, 'home'), 0o000);",
      '  tempDir();',
      '  assert.fail("planned failure");',
      '});',
      '',
    ].join('\n'));
    const { NODE_TEST_CONTEXT: _, ...env } = process.env;
    const result = spawnSync(process.execPath, ['--test', join(base, 'sealed.test.ts')], { cwd: base, encoding: 'utf8', env: { ...env, TMPDIR: temp, TMP: temp, TEMP: temp } });
    const output = result.stdout + result.stderr;
    assert.match(output, /planned failure/);
    assert.doesNotMatch(output, /ENOTEMPTY|EACCES/);
    assert.deepEqual(readdirSync(temp).filter((name) => name.startsWith('specstral-')), []);
  } finally {
    unseal(base);
    rmSync(base, { recursive: true, force: true });
  }
});
