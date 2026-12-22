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
