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
