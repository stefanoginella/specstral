import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { ROOT, read, tempDir, write } from './helpers.ts';

// The names command, copied from the `- Secrets:` line of the AGENTS.md block.
const line = read(ROOT, 'plugin/templates/agents-block.md').split('\n').find((l) => l.startsWith('- Secrets:')) ?? '';
const script = /node -e '(.+?)' '<file>'/.exec(line)?.[1] ?? '';

function names(env: string): string[] {
  const dir = tempDir();
  write(dir, '.env', env);
  const result = spawnSync(process.execPath, ['-e', script, join(dir, '.env')], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.split('\n').filter((n) => n !== '');
}

const shapes: Array<[string, string, string]> = [
  [
    'an unquoted multi-line PEM value whose last base64 line ends in =',
    'APP_NAME=demo\nSIGNING_KEY=-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANinventedFAKEbase64lineONE\ninventedFAKEbase64lastLINEqz8=\n-----END PRIVATE KEY-----\nPORT=3000\n',
    'inventedFAKEbase64lastLINEqz8',
  ],
  [
    'a double-quoted multi-line JSON value with escaped quotes',
    'SERVICE_ACCOUNT="{\n  \\"type\\": \\"service_account\\",\n  \\"private_key\\": \\"-----BEGIN PRIVATE KEY-----\\\\ninventedJSONkeyLINEab12==\\\\n-----END PRIVATE KEY-----\\\\n\\",\n}"\nPORT=3000\n',
    'inventedJSONkeyLINEab12',
  ],
  [
    'an unclosed quote followed by a line with =',
    'API_TOKEN="inventedUNCLOSEDtoken123\ninventedSECONDline=abc\nDEBUG=1\n',
    'inventedSECONDline',
  ],
  [
    'a line without a key that holds a connection string with a password',
    'APP_NAME=demo\npostgres://admin:inventedPW4421@db.local/app?sslmode=require\nPORT=3000\n',
    'inventedPW4421',
  ],
];

test('the names command form is in the block line', () => {
  assert.match(script, /parseEnv/);
});

for (const [shape, env, value] of shapes) {
  test(`the names command prints no part of a value: ${shape}`, () => {
    const printed = names(env);
    assert.deepEqual(printed.filter((n) => n.includes(value)), [], `printed names: ${JSON.stringify(printed)}`);
  });
}
