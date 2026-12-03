import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clientCommit, commitAll, originHead, runClient, sh, workspaceUnit, write, type WorkspaceUnit } from './helpers.ts';

// Findings F-11 and F-24 of M-025: git cannot make the client release branch release/<slugs> when the
// client repo holds a branch release (refs/heads/release, or refs/remotes/<remote>/release: "cannot
// lock ref ... 'refs/heads/release' exists"), or when the part after release/ is over 200 bytes ("File
// name too long"); the set form then ends the client-branch line in " blocked"
// (.specstral/architecture/workspace-combined-release.md ## Verb).

// Done quicks, each on its own q-###- root branch, each with one client commit on its fix/<slug>
// branch listed in ## Client commits; the root stays on main, origin/HEAD names main.
function quicks(slugs: string[]): WorkspaceUnit {
  const ws = workspaceUnit();
  originHead(ws.client);
  slugs.forEach((slug, at) => {
    const id = `Q-${String(at + 1).padStart(3, '0')}`;
    sh(ws.client, 'switch', '-q', '-c', `fix/${slug}`, 'main');
    const sha = clientCommit(ws.client, { [`src/${at}.ts`]: 'export const done = true;\n' }, `fix: part ${at}`);
    sh(ws.client, 'switch', '-q', 'main');
    sh(ws.root, 'switch', '-q', '-c', `${id.toLowerCase()}-${slug}`, 'main');
    write(ws.root, `.specstral/quick/${id}-${slug}.md`, `---\nid: ${id}\ntitle: part ${at}\ntype: feature\nrigor: lean\nstatus: done\nchangelog:\n  - "Fixed: part ${at}."\n---\n\n## Spec\n\nFix it.\n\n### Acceptance criteria\n\n- AC-01: It works, when the cart shows.\n\n## Client commits\n\n- ${sha}: fix: part ${at}\n`);
    commitAll(ws.root, `docs: record part ${at}`);
    sh(ws.root, 'switch', '-q', 'main');
  });
  return ws;
}

const ids = (n: number) => Array.from({ length: n }, (_, at) => `Q-${String(at + 1).padStart(3, '0')}`);

test('repro: a local branch release blocks the client release branch', () => {
  const ws = quicks(['login-timeout', 'export-csv']);
  sh(ws.client, 'branch', 'release', 'main');
  const result = runClient(['workspace', 'release', ...ids(2)], ws.root, ws.client);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^client-branch: release\/login-timeout-export-csv blocked\n/);
});

test('repro: a remote-tracking branch release of any remote blocks the client release branch', () => {
  const ws = quicks(['login-timeout', 'export-csv']);
  sh(ws.client, 'remote', 'add', 'upstream', 'git@github.com:acme/shop.git');
  sh(ws.client, 'update-ref', 'refs/remotes/upstream/release', 'main');
  const result = runClient(['workspace', 'release', ...ids(2)], ws.root, ws.client);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^client-branch: release\/login-timeout-export-csv blocked\n/);
});

test('repro: a client release branch name over 200 bytes after release/ is blocked', () => {
  const slugs = ['a', 'b', 'c', 'd', 'e', 'f'].map((c) => `${c}${'-part'.repeat(7)}-end`.slice(0, 40));
  const ws = quicks(slugs);
  const result = runClient(['workspace', 'release', ...ids(6)], ws.root, ws.client);
  assert.equal(result.status, 0, result.stderr);
  assert.ok(Buffer.byteLength(slugs.join('-')) > 200);
  assert.match(result.stdout, new RegExp(`^client-branch: release/${slugs.join('-')} blocked\\n`));
});

test('control: with no branch release and a short name, the client release branch is not blocked', () => {
  const ws = quicks(['login-timeout', 'export-csv']);
  const result = runClient(['workspace', 'release', ...ids(2)], ws.root, ws.client);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^client-branch: release\/login-timeout-export-csv\n/);
});
