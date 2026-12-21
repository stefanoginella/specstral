import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// M-035 D-09 (review F-01): the reader that saw a value compares it with a placeholder or a documented local
// default, so both cases sit in the - Secrets: core that each agent file holds, not in the session line.

const PLUGIN = join(ROOT, 'plugin');
const AGENTS = readdirSync(join(PLUGIN, 'agents')).filter((name) => name.endsWith('.md')).map((name) => `agents/${name}`);
const line = (file: string, label: string) => readFileSync(join(PLUGIN, file), 'utf8').replaceAll('\r\n', '\n').split('\n').find((l) => l.startsWith(`${label} `)) ?? '';

const CASES = ['`changeme`, `<your-key>`', 'local default in the docs gets one only when a seen value differs from it', 'an unseen value gets none'];

test('each agent file holds the placeholder and local-default cases in its - Secrets: line', () => {
  assert.ok(AGENTS.length >= 7, AGENTS.join(' '));
  for (const file of AGENTS) {
    const core = line(file, '- Secrets:');
    for (const phrase of CASES) assert.ok(core.includes(phrase), `${file}: no "${phrase}"`);
  }
});

test('the - Secrets in a session: line no longer holds the placeholder and local-default cases', () => {
  for (const file of ['templates/agents-block.md', 'references/start.md']) {
    const session = line(file, '- Secrets in a session:');
    assert.ok(session, `${file}: no session line`);
    for (const phrase of CASES) assert.equal(session.includes(phrase), false, `${file}: "${phrase}" in the session line`);
  }
});
