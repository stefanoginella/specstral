import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clientCommit, commitAll, runClient, sh, workspaceUnit, write } from './helpers.ts';

// A workspace combined release of Q-001 and Q-002 starts from the root default branch; a drop of
// Q-002 leaves one quick, and the verb runs with the remaining set (release-combined-workspace.md:15).
test('repro: after a drop that leaves one quick, the verb with the remaining set gives the client facts from the default branch', () => {
  const ws = workspaceUnit();
  sh(ws.client, 'tag', '-a', 'v1.2.0', '-m', 'v1.2.0');
  for (const [id, slug] of [['Q-001', 'login-timeout'], ['Q-002', 'export-csv']] as const) {
    sh(ws.client, 'switch', '-q', '-c', `fix/${slug}`, 'main');
    const sha = clientCommit(ws.client, { [`src/${slug}.ts`]: 'export const done = true;\n' }, `fix: ${slug}`);
    sh(ws.client, 'switch', '-q', 'main');
    sh(ws.root, 'switch', '-q', '-c', `${id.toLowerCase()}-${slug}`, 'main');
    write(ws.root, `.specstral/quick/${id}-${slug}.md`, `---\nid: ${id}\ntitle: ${slug}\ntype: feature\nrigor: lean\nstatus: done\nchangelog:\n  - "Fixed: the ${slug}."\n---\n\n## Spec\n\nFix it.\n\n### Acceptance criteria\n\n- AC-01: It works, when the cart shows.\n\n## Client commits\n\n- ${sha}: fix: ${slug}\n`);
    commitAll(ws.root, `docs: record ${slug}`);
    sh(ws.root, 'switch', '-q', 'main');
  }
  assert.equal(sh(ws.root, 'symbolic-ref', '--short', 'HEAD').trim(), 'main');
  const set = runClient(['workspace', 'release', 'Q-001', 'Q-002'], ws.root, ws.client);
  assert.equal(set.status, 0, set.stderr);
  const remaining = runClient(['workspace', 'release', 'Q-001'], ws.root, ws.client);
  assert.equal(remaining.status, 0, `the verb with the remaining set refused: ${remaining.stderr}`);
  assert.match(remaining.stdout, /^client-branch: fix\/login-timeout$/m);
});
