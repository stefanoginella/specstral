import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join, resolve } from 'node:path';
import { commitAll, guardProject, guardReason, sh, write, type GuardCall, type GuardTable } from './helpers.ts';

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
    // Git reads <rev>:<path> and :/<path> from the top of the repo.
    ['cd web && git show HEAD:.env', '.env'],
    ['git -C web show HEAD:.env', '.env'],
    ['cd web && git show HEAD:web/.env', 'web/.env'],
    ['cd web && git log -p -- :/.env', '.env'],
    ["cd web && git log -p -- ':(top).env'", '.env'],
    ['cd web && echo HEAD:.env | git cat-file --batch', '.env'],
    ['cd web && git show HEAD:./.env', 'web/.env'],
    ['cd web && git log -p -- .env', 'web/.env'],
    ['cd web && git log -L 1,5:.env', 'web/.env'],
    ['git -C workspace/src show HEAD:.env', 'workspace/.env'],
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

test('git reads <rev>:<path> and :/ from the top of the repo, and ./, a plain pathspec, and -L from the current folder', () => {
  write(ROOT, 'note.txt', 'top\n');
  write(ROOT, 'web/note.txt', 'web\n');
  commitAll(ROOT);
  const web = join(ROOT, 'web');
  assert.equal(sh(web, 'show', 'HEAD:note.txt'), 'top\n');
  assert.equal(sh(ROOT, '-C', 'web', 'show', 'HEAD:note.txt'), 'top\n');
  assert.equal(sh(web, 'show', 'HEAD:./note.txt'), 'web\n');
  assert.match(sh(web, 'log', '-p', '--', ':/note.txt'), /\+top/);
  assert.match(sh(web, 'log', '-p', '--', 'note.txt'), /\+web/);
  assert.match(sh(web, 'log', '-L', '1,1:note.txt'), /\+web/);
});

test('Q-039.AC-02: a file whose folder the text does not show stands as <file> in the names command', async () => {
  for (const command of ['cd "$DIR" && cat .env', 'cat "$DIR/.env"', 'cat ~/.env', 'cat web/.env*']) {
    assert.equal(named(await guardReason(ROOT, command)), '<file>', command);
  }
});

// Each part that the reason must name, and none that it must not.
async function names(command: string, parts: RegExp[], options: GuardTable = {}, not: RegExp[] = []): Promise<string> {
  const reason = await guardReason(ROOT, command, options);
  for (const part of parts) assert.match(reason, part, command);
  for (const part of not) assert.doesNotMatch(reason, part, command);
  return reason;
}

test('Q-039.AC-03: the reason of a remote read says where its commands run, and names the read of the remote name and of another key', async () => {
  const read = "git -C 'workspace' -c core\\.fsmonitor=false --no-optional-locks config --get";
  const parts = [/from the project root/, new RegExp(`${read} branch\\.<branch>\\.remote`), new RegExp(`${read} <key>`)];
  await names('git remote -v', parts, { cwd: CLIENT });
  await names('git -C workspace config --list', parts);
});

test('Q-039.AC-04: the reason of client git names both forms and no list of the write commands, and stays short', async () => {
  const client: GuardTable = { hook: 'guard-client' };
  const reason = await names('git -C workspace checkout -- a.ts', [/from the project root/, /A\.\.B/, /--cached/, /your instructions name/, /-m or --no-edit/], client, [/restore|worktree|merge-tree|\bswitch\b/]);
  assert.ok(reason.length <= 620, `${reason.length} characters: ${reason}`);
  await names('git -C workspace status', [/specstral status/, /number of changed files/], client);
});

test('Q-039.AC-04: the reason of a cd names the subshell form, and no git with only -C', async () => {
  await names('cd workspace && npm test', [/\(cd 'workspace' && <command>\)/, /two safe forms/], { hook: 'guard-client' }, [/-C/]);
});

test('Q-039.AC-02: the reason names a next step that works: ls and test -f for a key file, --env-file for a call that loads the file, and a check that prints no value for the environment', async () => {
  await names('cat certs/server.key', [/\bls\b/, /test -f/]);
  await names('cat .env', [], {}, [/test -f/, /--env-file/]);
  await names('export $(cat .env | xargs)', [/node --env-file=<file>/]);
  await names('env', [/printenv <NAME>/, /test -n "\$NAME" && echo set/]);
});
