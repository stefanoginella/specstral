import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { lintSharedRuns } from '../scripts/lint-prompts.ts';
import { tempDir } from './helpers.ts';

test('a 50-word run in a "- History:" line of a file that no equal-line rule keeps is still checked', () => {
  const dir = tempDir('specstral-shared-run-label-');
  const words = Array.from({ length: 50 }, (_, i) => `w${String(i + 1).padStart(2, '0')}`).join(' ');
  const files: Record<string, string> = {
    'references/a.md': `# Alpha\n\n- History: ${words}\n`,
    'references/b.md': `# Beta\n\nbeta ${words} zeta.\n`,
  };
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
  const issues = lintSharedRuns(dir, []).filter((i) => i.rule === 'shared-run');
  assert.equal(issues.length, 1, 'expected one shared-run issue for references/a.md and references/b.md');
});
