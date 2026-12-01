import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { lintPlugin } from '../scripts/lint-prompts.ts';
import { ROOT, tempDir } from './helpers.ts';

// The `secrets` lint rule keeps the `- Secrets:` line of templates/agents-block.md equal in
// references/start.md and in each agent file (.specstral/architecture/prompt-rules.md), also in an
// agent file that a later change adds (M-013.AC-05).

const line = '- Secrets: read only the variable names of a secret file, never a value.';
const agents = readdirSync(join(ROOT, 'plugin', 'agents')).filter((name) => name.endsWith('.md'));
const copies = ['references/start.md', ...[...agents, 'new-agent.md'].map((name) => `agents/${name}`)];

function plugin(changed: string | undefined): string {
  const dir = tempDir('specstral-secrets-');
  for (const file of ['templates/agents-block.md', ...copies]) {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), `# File\n\n${file === changed ? line.replace('variable names', 'names') : line}\n`);
  }
  return dir;
}

const secrets = (changed?: string) => lintPlugin(plugin(changed)).filter((issue) => issue.rule === 'secrets').map((issue) => issue.file);

test('the secrets lint rule names exactly the copy whose line differs, for start.md and each agent file', () => {
  assert.deepEqual(secrets(), []);
  for (const file of copies) assert.deepEqual(secrets(file), [file], file);
});
