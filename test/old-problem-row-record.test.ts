import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// The release runs in a new session and reads the record, never the chat summary. As in
// backlog-row-rules.test.ts, a rule is found by its content: no test pins the file that holds it.
const PLUGIN = join(ROOT, 'plugin');
const LINES = [
  ...readdirSync(join(PLUGIN, 'references')).filter((name) => name.endsWith('.md')).map((name) => `references/${name}`),
  ...readdirSync(join(PLUGIN, 'skills')).map((name) => `skills/${name}/SKILL.md`),
].flatMap((file) => readFileSync(join(PLUGIN, file), 'utf8').split('\n'));

test('M-043 F-01: the record of a quick names as taken a row of the initiative branch that the fix of an old problem covers', () => {
  const says = LINES.some((line) => /\bold problem\b/i.test(line) && /\binitiative branch\b[^\n]*(?:\brecord\b|`## Findings`)[^\n]*\btaken\b/.test(line));
  assert.ok(says, 'no rule of plugin/ says that the record, not only the summary, names such a row as taken');
});
