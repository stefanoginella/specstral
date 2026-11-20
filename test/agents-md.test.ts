import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

test('M-006.AC-08: AGENTS.md ## Product says the product spec and the project are one repo, with its Why', () => {
  const text = readFileSync(join(ROOT, 'AGENTS.md'), 'utf8');
  const product = text.match(/\n## Product\n([\s\S]*?)(?=\n## |$)/)?.[1] ?? '';
  const line = product.split('\n').find((l) => l.includes('one repo')) ?? '';
  assert.match(line, /product spec and the project are one repo/);
  assert.match(line, /`\.specstral\/architecture\.md` and its area files describe the plugin in all projects/);
  assert.match(line, /`plugin\/` implements it/);
  assert.match(line, /`constitution\.md`, `testing\.md`, and `config\.yaml` are the rules of this repo only/);
  assert.match(line, /Why: /);
});
