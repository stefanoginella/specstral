import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// M-013.AC-06: the README `## Sandbox` section shows the steps for a `rotate` row.
test('M-013.AC-06: the README Sandbox subsection of the rotate row holds a numbered list of steps', () => {
  const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
  const section = /\n## Sandbox\n([\s\S]*?)(?=\n## |$)/.exec(readme)?.[1] ?? '';
  const subsection = /\n### [^\n]*\brotate\b[^\n]*\n([\s\S]*?)(?=\n### |$)/.exec(section)?.[1] ?? '';
  const steps = subsection.split('\n').filter((l) => /^\d+\. \S/.test(l));
  assert.ok(steps.length >= 2, `steps: ${JSON.stringify(steps)}`);
  assert.deepEqual(steps.map((l) => Number(/^\d+/.exec(l)?.[0])), steps.map((_, i) => i + 1));
});
