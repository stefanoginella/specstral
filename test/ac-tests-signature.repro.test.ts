import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { WS_BRANCH, WS_REPORT, commitAll, read, runClient, sh, tempDir, workspaceUnit, write, wsReport, WS_SPEC } from './helpers.ts';

// Repro: a user global git config with log.showSignature=true (spec D-02 lets the user's global
// config run) and a signed client AC-test commit. The tamper check reads `git log -1 --format=%H`
// (src/ac-tests.ts:235) without -c log.showSignature=false, so the signature line comes first.

const CART_TESTS = "import { test } from 'node:test';\n\ntest('cart shows the total', () => {});\ntest('cart shows zero when empty', () => {});\n";
const MAP = ['M-001.AC-01: workspace/test/cart.test.js: cart shows the total', 'M-001.AC-02: workspace/test/cart.test.js: cart shows zero when empty'];

function signedSetup(showSignature: boolean) {
  const home = tempDir('specstral-home-');
  execFileSync('ssh-keygen', ['-q', '-t', 'ed25519', '-N', '', '-f', join(home, 'key'), '-C', 'signer']);
  write(home, 'allowed', `client@example.com ${read(home, 'key.pub')}`);
  write(home, 'gitconfig', `[gpg]\n\tformat = ssh\n[gpg \"ssh\"]\n\tallowedSignersFile = ${join(home, 'allowed')}\n[user]\n\tsigningkey = ${join(home, 'key')}\n[log]\n\tshowSignature = ${showSignature}\n`);
  const env = { HOME: home, GIT_CONFIG_GLOBAL: join(home, 'gitconfig') };
  const ws = workspaceUnit({ building: true });
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  write(ws.client, 'test/cart.test.js', CART_TESTS);
  sh(ws.client, 'add', '-A');
  execFileSync('git', ['commit', '-q', '-S', '-m', 'test: add the cart tests'], { cwd: ws.client, env: { ...process.env, ...env } });
  const commit = sh(ws.client, 'rev-parse', 'HEAD').trim();
  write(ws.root, WS_REPORT, `${wsReport([`${commit}: test: add the cart tests`], [`${commit}: npm test → 2 failing`, ...MAP])}\n## Checklist\n\n- [x] AC-01\n- [x] AC-02\n`);
  const set = runClient(['set', 'M-001', 'building', '--ac-tests'], ws.root, ws.client, env);
  assert.equal(set.status, 0, set.stderr);
  commitAll(ws.root, 'docs: record the AC-test commit');
  return { ...ws, env, commit };
}

const tamper = (stdout: string) => stdout.split('\n').filter((l) => /^error \S+ tamper: /.test(l));

test('control: signed AC-test commit, log.showSignature=false: no tamper error, set done passes', () => {
  const t = signedSetup(false);
  assert.deepEqual(tamper(runClient(['check', 'M-001'], t.root, t.client, t.env).stdout), []);
  const done = runClient(['set', 'M-001', 'done'], t.root, t.client, t.env);
  assert.equal(done.status, 0, done.stderr);
  assert.match(read(t.root, WS_SPEC), /\nstatus: done\n/);
});

test('repro: signed AC-test commit, global log.showSignature=true: no tamper error, set done passes', () => {
  const t = signedSetup(true);
  const check = runClient(['check', 'M-001'], t.root, t.client, t.env);
  assert.deepEqual(tamper(check.stdout), [], check.stdout);
  const done = runClient(['set', 'M-001', 'done'], t.root, t.client, t.env);
  assert.equal(done.status, 0, done.stderr);
});

test('repro: signed AC-test commit, global log.showSignature=true: set done passes the tamper check', () => {
  const t = signedSetup(true);
  const done = runClient(['set', 'M-001', 'done'], t.root, t.client, t.env);
  assert.equal(done.status, 0, done.stderr);
});
