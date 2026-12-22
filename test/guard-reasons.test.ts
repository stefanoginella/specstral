import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join, resolve } from 'node:path';
import { guardProject, guardReason, type GuardCall } from './helpers.ts';

// The reasons of the tool guard (.specstral/architecture/tool-guard.md): the next step that each one
// names works from the folder of the hook input, because the denied call never ran.

const ROOT = guardProject();
const CLIENT = join(ROOT, 'workspace');

// The file that the names command of a reason reads: its last word.
const named = (reason: string) => /'([^']*)'$/.exec(reason)?.[1];

test('Q-039.AC-01, Q-039.AC-02: the names command of the reason reads the file of the denied call, also after a cd or with git -C', async () => {
  const cases: Array<[call: GuardCall, file: string, cwd?: string]> = [
    ['cat .env', '.env'],
    ['cat web/.env', 'web/.env'],
    ['cd web && cat .env', 'web/.env'],
    ['cd web && cat ../.env', '.env'],
    ["(cd 'workspace' && cat .env)", 'workspace/.env'],
    ['cat ../.env', '.env', CLIENT],
    ['git -C workspace show HEAD:.env', 'workspace/.env'],
    ['cd web && cat < .env', 'web/.env'],
    [`cd web && python3 -c "print(open('.env').read())"`, 'web/.env'],
    ['cd web && ls .env | xargs cat', 'web/.env'],
    ["find web -name .env | xargs cat", 'web/.env'],
    ["find web -name .env -exec cat {} +", 'web/.env'],
    ['grep -r --include=.env TOKEN web', 'web/.env'],
    [{ tool_name: 'Grep', tool_input: { pattern: 'TOKEN', path: 'web', glob: '.env' } }, 'web/.env'],
    [{ tool_name: 'Read', tool_input: { file_path: join(ROOT, 'web/.env') } }, 'web/.env'],
  ];
  await Promise.all(
    cases.map(async ([call, file, cwd = ROOT]) => {
      const reason = await guardReason(ROOT, call, { cwd });
      assert.equal(resolve(cwd, named(reason) ?? ''), join(ROOT, file), `${JSON.stringify(call)}: ${reason}`);
    }),
  );
});

test('Q-039.AC-02: a file whose folder the text does not show stands as <file> in the names command', async () => {
  for (const command of ['cd "$DIR" && cat .env', 'cat "$DIR/.env"', 'cat ~/.env', 'cat web/.env*']) {
    assert.equal(named(await guardReason(ROOT, command)), '<file>', command);
  }
});
