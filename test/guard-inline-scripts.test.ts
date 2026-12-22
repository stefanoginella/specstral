import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guardReason, guardTable, project } from './helpers.ts';

// The inline scripts of the tool guard (.specstral/architecture/tool-guard.md ## Secrets): what a
// script reads and prints decides, not its look.

const ROOT = project();

test('Q-039.AC-05: a script that reads an example file in a folder, or the key member of an object, runs', () =>
  guardTable(ROOT, {
    allowed: [
      `python3 -c "print(open('web/.env.example').read())"`,
      `node -e 'console.log(require("fs").readFileSync("web/.env.example","utf8"))'`,
      `node -p 'require("./package.json").key'`,
      `node -p 'event.key'`,
      `perl -e 'print 1;' -e 'print "a/b".$x->{f}.key'`,
    ],
  }));

test('Q-039.AC-02: the reason for a script that reads a secret file names the file, and no other text of the script', async () => {
  await guardTable(ROOT, {
    denied: [`python3 -c "print(open('web/.env').read())"`, `python3 -c "print('placeholder-token-1234' in open('web/.env').read())"`, `node -e 'console.log(1)' web/.env`, `perl -e 'print 1;' -e 'open(F, "web/.env"); print <F>'`],
    reason: /^web\/\.env is a secret file/,
  });
  assert.doesNotMatch(await guardReason(ROOT, `python3 -c "print('placeholder-token-1234' in open('web/.env').read())"`), /placeholder/);
});
