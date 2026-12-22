import { test } from 'node:test';
import { guardTable, project } from './helpers.ts';

// The read and line tools of the tool guard (.specstral/architecture/tool-guard.md ## Secrets): one
// question decides, whether the call prints a part of the secret file.

const ROOT = project();
const SECRET = /(?:\.env|server\.key|cert\.pem) is a secret file/;

test('Q-039.AC-02: tee, dd, view, iconv, and openssl that print a secret file are denied, and run when they print nothing of it', () =>
  guardTable(ROOT, {
    denied: [
      'tee < .env',
      'tee copy.txt < .env',
      'dd if=.env',
      'dd < .env',
      'dd if=.env of=/dev/stdout',
      'view .env',
      'iconv -f utf8 .env',
      'iconv -f utf8 -t ascii < .env',
      'openssl rsa -in certs/server.key -text',
      'openssl rsa -in certs/server.key -noout -text',
      'openssl x509 -in cert.pem',
      'openssl enc -base64 -in .env',
      'openssl enc -base64 < .env',
      "find . -name '.env' -exec dd if={} \\;",
    ],
    reason: SECRET,
    allowed: [
      'echo A=1 | tee -a .env',
      'dd if=/dev/zero of=.env count=1',
      'dd if=.env of=.env.bak',
      'cp .env .env.bak',
      'iconv -f utf8 README.md',
      'openssl x509 -in cert.pem -noout -dates',
      'openssl rsa -in certs/server.key -pubout',
      'openssl rsa -in certs/server.key -out plain.key',
      'openssl req -new -key certs/server.key -out server.csr',
      'openssl verify cert.pem',
    ],
  }));

test('Q-039.AC-05: a pipe whose last part prints nothing of the secret file or the environment runs, and each other pipe is denied', async () => {
  await guardTable(ROOT, {
    denied: ['cat .env | sort', 'cat .env | cut -d= -f1', 'cat .env | tee copy.txt', 'cat .env >&2 | wc -l', 'cat .env | grep -q X; cat .env | sort', 'cat .env | { grep -q X; cat .env; }', 'export $(cat .env | xargs)', 'cat .env | unknown-tool'],
    reason: SECRET,
    allowed: [
      "grep -v '^A=' .env | sort > .env.new",
      'cat .env | grep -q X',
      'cat .env | sort | grep -c TOKEN && echo ok',
      'cat .env | wc -l',
      'cat .env | tr a b | openssl enc -base64 -out copy.txt',
      'sort < .env | tee copy.txt > /dev/null',
      'cat .env | (sort > copy.txt)',
      'env | sort > /tmp/x',
      'printenv | wc -l',
      'env | grep -q TOKEN',
    ],
  });
  await guardTable(ROOT, { denied: ['npm test; printenv | sort', 'env | cut -d= -f1', 'env >&2 | wc -l'], reason: /every environment variable/ });
});

test('Q-039.AC-02: a read of a secret file is denied next to a heredoc whose body the guard cannot read', () =>
  guardTable(ROOT, {
    denied: [
      'cat .env; cat <<EOF\nIt costs `5\nEOF',
      'cat .env\ncat > notes.md <<EOF\nUse ${NAME\nEOF',
      'cat > notes.md <<EOF\nUse $(date\nEOF\ncat .env',
      'cat > notes.md <<EOF\nIt costs `5\nEOF\ncd web && cat ../.env',
      'cat <<EOF\n$(cat .env) and `5\nEOF',
      'cat <<A <<B\n`\nA\n$(cat .env)\nB',
    ],
    reason: SECRET,
    allowed: ['cat <<EOF\nIt costs `5\nEOF', 'cat <<EOF\nUse ${NAME\nEOF\ncat README.md'],
  }));

// The guard lets a whole call run when it cannot read one part of it, so each form of the shell stands
// in a call that also reads a secret file.
test("Q-039.AC-02: a read of a secret file is denied behind &, after &>, in a function, a case, and a [[ ]] list, and after an array, a $'…' string, and (( ))", () =>
  guardTable(ROOT, {
    denied: [
      'cat .env &',
      'npm start & cat .env',
      'npm test &> out.txt; cat .env',
      'f() { cat .env; }; f',
      'function f { cat .env; }; f',
      '[[ -f .env ]] && cat .env',
      'case x in x) cat .env;; esac',
      'case $1 in a|b) ls;; (*) cat .env; esac',
      'a=(1 2); cat .env',
      "cat $'.env'",
      '((i=1)); cat .env',
      'echo $((1+2)); cat .env',
    ],
    reason: SECRET,
  }));

test('Q-039.AC-02, Q-039.AC-05: an output to a file runs, also of a group or of the environment, and one to a terminal or a descriptor is denied', async () => {
  await guardTable(ROOT, {
    denied: ['cat .env > /dev/stdout', 'cat .env > /dev/stderr', 'cat .env > /dev/fd/2', 'cat .env > /dev/tty', '{ cat .env >&2; } > out.txt'],
    reason: SECRET,
    allowed: ['env > out.txt', '{ cat .env; } > out.txt', 'for i in 1 2; do cat .env; done > out.txt', "bash -c 'cat .env' > out.txt"],
  });
  await guardTable(ROOT, { denied: ['env > /dev/stdout'], reason: /every environment variable/ });
});

test('Q-039.AC-01: a Grep whose glob names a secret file among several patterns is denied', () => {
  const grep = (glob: string) => ({ tool_name: 'Grep', tool_input: { pattern: 'TOKEN', glob, output_mode: 'content' } });
  return guardTable(ROOT, {
    denied: ['{.env,.env.local}', '*.ts, .env', '*.{ts,pem}', '*.ts .env.local'].map(grep),
    reason: /(?:\.env|\.env\.local|\*\.pem) is a secret file/,
    allowed: ['*.{ts,js}', '*.ts, !.env', '{.env.example,*.md}'].map(grep),
  });
});

test('Q-039.AC-02: a call of a shell function with "$@" that prints a secret file is denied, also when the function calls itself', () =>
  guardTable(ROOT, {
    denied: [
      'r() { cat "$@"; }; r .env',
      'r() { cat "$@" 2>/dev/null; }; ls | r .env',
      'r() { sudo cat .env "$@"; }; r',
      'run() { "$@"; }; run cat .env',
      'r() { cat "$@"; }; r README.md > out.txt; r .env',
      'r() { cat $(cat .env) "$@"; }',
      'f() { eval "f; f" "$@"; }; f; cat .env',
    ],
    reason: SECRET,
    allowed: ['r() { cat "$@"; }; r README.md', 'r() { cat .env "$@"; }', 'r() { cat "$@"; }; r .env > .env.bak', 'r() { cat "$@"; } > out.txt; r .env', 'q() { grep -q "$@"; }; q TOKEN .env'],
  }));

test('the guard ends within its time limit on many calls of a function with a long body', () =>
  guardTable(ROOT, { denied: [`f() { echo ${'a '.repeat(40_000)}"$@"; }; ${'f;'.repeat(40_000)} cat .env`], reason: SECRET }));
