import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { project, read, run, tempDir, write } from './helpers.ts';

// Q-020.AC-01 (B-086): a user global git config with log.showSignature=true and signed commits. The
// root `git log` reads of ID allocation and of `status` get the signature text before their
// --format output. The signer's principal holds an ID-like token, as a key name can.

function signer(showSignature: boolean): Record<string, string> {
  const home = tempDir('specstral-home-');
  execFileSync('ssh-keygen', ['-q', '-t', 'ed25519', '-N', '', '-f', join(home, 'key'), '-C', 'signer']);
  write(home, 'allowed', `Q-090 ${read(home, 'key.pub')}`);
  write(home, 'gitconfig', `[gpg]\n\tformat = ssh\n[gpg "ssh"]\n\tallowedSignersFile = ${join(home, 'allowed')}\n[user]\n\tsigningkey = ${join(home, 'key')}\n[log]\n\tshowSignature = ${showSignature}\n`);
  return { HOME: home, GIT_CONFIG_GLOBAL: join(home, 'gitconfig') };
}

function signedCommit(root: string, env: Record<string, string>, message: string): void {
  execFileSync('git', ['add', '-A'], { cwd: root, env: { ...process.env, ...env } });
  execFileSync('git', ['commit', '-q', '-S', '--allow-empty', '-m', message], { cwd: root, env: { ...process.env, ...env } });
}

const quickFile = (n: number, status: string) => `---\nid: Q-00${n}\ntitle: quick ${n}\ntype: feature\nrigor: lean\nstatus: ${status}\n---\n`;

function newQuick(showSignature: boolean): string {
  const root = project();
  const env = signer(showSignature);
  write(root, '.specstral/quick/Q-001-q1.md', quickFile(1, 'released'));
  signedCommit(root, env, 'docs: add a quick');
  const result = run(['new', 'Q', 'next'], root, env);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}

test('Q-020.AC-01: new allocates the same next ID with log.showSignature=true and signed commits', () => {
  assert.match(newQuick(false), /^Q-002 /, 'control: the next ID without signature display');
  assert.match(newQuick(true), /^Q-002 /);
});

function releaseStatus(showSignature: boolean): string {
  const root = project();
  const env = signer(showSignature);
  write(root, '.specstral/quick/Q-002-q2.md', quickFile(2, 'released'));
  signedCommit(root, env, 'chore: release v0.2.0\n\nRefs: Q-002');
  const result = run(['status'], root, env);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

test('Q-020.AC-01: status prints the same output with log.showSignature=true and signed commits', () => {
  const plain = releaseStatus(false);
  assert.match(plain, /^Next: \/specstral:release Q-002$/m, 'control: an untagged release is next');
  assert.equal(releaseStatus(true), plain);
});
