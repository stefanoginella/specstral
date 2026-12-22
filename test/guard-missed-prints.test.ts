import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { clientRepo, ignore, project, run, sh, workspaceKey } from './helpers.ts';

// Calls that print a secret or the client remote URL, and that the first version of the tool guard
// let run (Q-039 F-01, F-02, F-03, F-06).

const ROOT = project();
workspaceKey(ROOT, 'workspace/');
ignore(ROOT, '/workspace/');
clientRepo(join(ROOT, 'workspace'));
sh(join(ROOT, 'workspace'), 'remote', 'add', 'origin', 'https://user:placeholder-token-1234@github.com/example/shop.git');

function guard(command: string): string {
  const { status, stdout, stderr } = run(['hook', 'guard'], ROOT, {}, JSON.stringify({ cwd: ROOT, hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command } }));
  assert.deepEqual([status, stderr], [0, ''], command);
  return stdout;
}

function check(denied: string[], reason: RegExp, allowed: string[]): void {
  const missed = denied.filter((command) => !/"permissionDecision":"deny"/.test(guard(command)));
  assert.deepEqual(missed, [], 'these calls run');
  for (const command of denied) assert.match(guard(command), reason, command);
  assert.deepEqual(allowed.filter((command) => guard(command) !== ''), [], 'these calls are denied');
}

const SECRET = /\.env is a secret file/;

test('Q-039.AC-02: a secret file after an option whose value is optional is an input file, not the value of the option', () =>
  check(
    [
      'git blame -C .env',
      'git blame -M .env',
      'git blame -C -C -w .env',
      'git grep -O TOKEN .env',
      'git grep -Oless TOKEN -- .env',
      'git diff -Olists/order -- .env',
      'grep --context TOKEN .env',
      'grep -C TOKEN .env',
      'sed -l p .env',
      "ruby -K -e 'puts ARGF.read' .env",
      "find . -name .env | xargs --replace cat",
      "find . -name .env | xargs --max-lines cat",
    ],
    SECRET,
    ['git blame -C README.md', 'git blame -C40 -M20 README.md', 'grep -C 3 .env README.md', 'grep --context 3 .env README.md', 'sed -n -l 80 /.env/p README.md'],
  ));

test('Q-039.AC-02: an xargs that reads a secret file itself is denied, whatever command it runs', () =>
  check(
    ['xargs < .env', 'xargs -a .env echo', 'xargs --arg-file=.env -n 1 echo', 'xargs --arg-file .env', 'xargs -n 1 echo < .env', 'cd web && xargs -a ../.env'],
    SECRET,
    ['xargs < files.txt', 'xargs -a files.txt ls', 'ls | xargs ls -a .env', 'xargs < .env > out.txt'],
  ));

test('Q-039.AC-03: an xargs that reads the config file of the client repo is denied', () =>
  check(['xargs < workspace/.git/config', 'xargs -a workspace/.git/config echo'], /specstral workspace release/, ['xargs < .git/config']));

test('Q-039.AC-02: a command in $(…) or backticks in a heredoc with an unquoted end word is read, and one with a quoted end word or an escape is data', () =>
  check(
    [
      'cat <<EOF\n$(cat .env)\nEOF',
      'cat <<-EOF\n\tThe "file: `cat .env`\n\tEOF',
      "git commit -F - <<EOF\nit's ${BODY:-$(cat .env)}\nEOF",
      "bash <<EOF\necho '$(cat .env)'\nEOF",
      'cat <<A <<B\nfirst\nA\n$(cat .env)\nB',
      'cat <<A\n$(cat <<B\n$(cat .env)\nB\n)\nA',
    ],
    SECRET,
    [
      "cat <<'EOF'\n$(cat .env)\nEOF",
      'cat <<"EOF"\n`cat .env`\nEOF',
      'cat <<\\EOF\n$(cat .env)\nEOF',
      'cat <<EOF\ncat .env, \\$(cat .env), and \\`cat .env\\`\nEOF',
      'cat <<EOF\nIt costs $5, "open and $(date)\nEOF',
    ],
  ));

test('Q-039.AC-03: a command in a heredoc body runs in the folder of the command that reads the body', () =>
  check(['(cd workspace && cat <<EOF)\n$(git remote -v)\nEOF'], /specstral workspace release/, ['(cd workspace && ls); cat <<EOF\n$(git remote -v)\nEOF']));

const regexp = (pattern: string) => `git -C workspace config --get-regexp '${pattern}'`;

test('Q-039.AC-03: a --get-regexp pattern is read as git reads it, and one that the guard cannot read is denied', () =>
  check(
    [
      '^remote[[:punct:]]origin[.]url$',
      '^remote.[[:alnum:]]+.url',
      '^[[:alpha:]]*[.][^[:space:]]+[.]url$',
      '^remote[\\.]origin',
      'remote.[^]x]*url',
      '[[:<:]]url[[:>:]]',
      '\\<url\\>',
      '^(remote){,1}[.]origin',
      '^remote.[[.o.]]rigin',
      '*url',
    ].map(regexp),
    /specstral workspace release/,
    ['^user[[:punct:]]', '^[[:digit:]]', '^branch[.][^[:space:]]+[.]merge$', '^alias\\.'].map(regexp),
  ));
