import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WS_QUICK, WS_QUICK_BRANCH, clientCommit, commitAll, runClient, sh, workspaceUnit, write, wsQuick, type WorkspaceUnit } from './helpers.ts';

// The client names that become words of the release's client fetch, merge, and push
// (.specstral/architecture/workspace-flow.md ## Git in the client repo, M-021 F-14 and F-15): a
// remote name, the client default branch, and a tag prefix that starts with - are no plain word to
// git, so the verb refuses or skips them. A branch.<name>.remote value is never refused (M-021 D-19):
// the verb uses it only when it names a remote, and never prints it.

// A done quick Q-001 with a Fixed entry, the client tag v1.4.2 on main, and the client branch fix/typo.
function quick(): WorkspaceUnit {
  const ws = workspaceUnit();
  write(ws.root, WS_QUICK, wsQuick(ws.root).replace('\nstatus: defined\n', '\nstatus: done\nchangelog:\n  - "Fixed: the cart label reads Cart."\n'));
  commitAll(ws.root, 'docs: record the typo fix');
  clientCommit(ws.client, { 'package.json': '{\n  "name": "shop",\n  "version": "1.4.2"\n}\n' }, 'chore: release 1.4.2');
  sh(ws.client, 'tag', 'v1.4.2');
  sh(ws.client, 'switch', '-q', '-c', WS_QUICK_BRANCH);
  return ws;
}

const release = (ws: WorkspaceUnit) => runClient(['workspace', 'release', 'Q-001'], ws.root, ws.client);

test('a remote name and a local default branch that start with - are refused with rule workspace-config, each fix ending the options first', () => {
  const ws = quick();
  sh(ws.client, 'config', 'remote.--mirror.url', 'https://github.com/o/r.git');
  sh(ws.client, 'update-ref', 'refs/heads/--all', 'main');
  sh(ws.client, 'symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/heads/--all');
  const result = release(ws);
  assert.equal(result.status, 1, result.stdout);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /^workspace-config: /);
  assert.match(result.stderr, /remote rename -- --mirror <new-name>/);
  assert.match(result.stderr, /branch -m -- '--all' <new-name>/);
});

test('a branch remote value that starts with - or holds a URL is not refused, never printed, and the remote fact is origin', () => {
  for (const value of ['--upload-pack=touch', 'https://github.com/forker/shop.git']) {
    const ws = quick();
    sh(ws.client, 'remote', 'add', 'origin', 'https://gitlab.example.com/acme/shop.git');
    sh(ws.client, 'config', `branch.${WS_QUICK_BRANCH}.remote`, value);
    const result = release(ws);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /\nremote: other origin\n/);
    assert.doesNotMatch(result.stdout + result.stderr, /upload-pack|forker/);
  }
});

test('a branch remote value that names no remote of the client repo, such as ., falls back to origin', () => {
  const ws = quick();
  sh(ws.client, 'remote', 'add', 'origin', 'https://github.com/o/r.git');
  sh(ws.client, 'config', `branch.${WS_QUICK_BRANCH}.remote`, '.');
  const result = release(ws);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /\nremote: github o\/r origin\n/);
});

test('a tag whose prefix starts with - does not count', () => {
  const ws = quick();
  sh(ws.client, 'update-ref', 'refs/tags/-v9.0.0', 'main');
  const result = release(ws);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /\ntag: v1\.4\.2 -> v1\.4\.3\n/);
});
