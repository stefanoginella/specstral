import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renameSync } from 'node:fs';
import { join } from 'node:path';
import { WS_BRANCH, WS_REPORT, WS_SPEC, clientCommit, commitAll, read, run, sh, tempDir, workspaceUnit, write } from './helpers.ts';

// A healthy partial clone (blob:none) as the client repo: a read that needs a blob which is not local fetches it and
// gives the right answer, never "nothing there" (M-050 F-60).
function partialClone(): { root: string; env: Record<string, string>; cart: string } {
  const { root, client } = workspaceUnit();
  write(root, WS_SPEC, read(root, WS_SPEC).replace('\nstatus: defined\n', '\nstatus: done\n'));
  write(root, WS_REPORT, '---\nid: M-001\nchangelog:\n  - "Added: the cart."\n---\n\n## Checklist\n\n- [x] AC-01: total\n- [x] AC-02: zero\n- [x] review\n- [x] verify\n');
  commitAll(root, 'docs: record the cart');
  sh(client, 'switch', '-q', '-c', WS_BRANCH);
  clientCommit(client, { 'AGENTS.md': '<!-- specstral:start -->\n' }, 'docs: add the notes');
  clientCommit(client, { 'AGENTS.md': '# Agents\n' }, 'docs: change the notes');
  sh(client, 'switch', '-q', '-c', 'cart', 'main');
  const cart = clientCommit(client, { 'src/cart.ts': 'export const cart = 1;\n', 'src/pay.ts': 'export const pay = 2;\n' }, 'feat: add the cart');
  sh(client, 'switch', '-q', 'main');
  clientCommit(client, { 'package.json': '{ "version": "1.5.0" }\n', 'CHANGELOG.md': '# Changelog\n\n## 1.5.0\n\n- A fix.\n' }, 'chore: release 1.5.0');
  sh(client, 'tag', 'v1.5.0');
  sh(client, 'config', 'uploadpack.allowFilter', 'true');
  sh(client, 'config', 'uploadpack.allowAnySHA1InWant', 'true');
  const outside = tempDir();
  renameSync(client, join(outside, 'shop.git'));
  // The clone has a GitHub URL; the user's global config maps it to the local origin, so no network is used.
  const url = 'https://github.com/acme/shop.git';
  write(outside, 'gitconfig', `[url "file://${join(outside, 'shop.git')}"]\n\tinsteadOf = ${url}\n`);
  sh(root, '-c', `include.path=${join(outside, 'gitconfig')}`, 'clone', '-q', '--filter=blob:none', '-b', WS_BRANCH, url, client);
  return { root, env: { GIT_CONFIG_GLOBAL: join(outside, 'gitconfig') }, cart };
}

const READS: Array<[name: string, args: string[], input: (cart: string) => string, right: RegExp]> = [
  ['target', ['target', 'origin/cart'], () => '', /size: 2 files/],
  ['check', ['check', 'M-001'], () => '', /workspace-trace: .*AGENTS\.md/],
  ['workspace release', ['workspace', 'release', 'I-001'], () => '', /version-file: package\.json 1\.5\.0\nchangelog: CHANGELOG\.md/],
  ['quote', ['quote'], (cart) => `${cart}:workspace/src/cart.ts:1 export const cart\n`, /quote: 1 found, 0 not found/],
];
for (const [name, args, input, right] of READS) {
  test(`M-050 F-60: ${name} in a partial clone gives the right answer for a blob that is not local`, () => {
    const { root, env, cart } = partialClone();
    const { stdout, stderr } = run(args, root, env, input(cart));
    assert.match(stdout + stderr, right);
  });
}
