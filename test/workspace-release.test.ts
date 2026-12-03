import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { WS_BRANCH, WS_QUICK, WS_QUICK_BRANCH, WS_REPORT, WS_SPEC, clientCommit, commitAll, originHead, read, run, runClient, sh, tempDir, workspaceUnit, write, wsQuick, type RunResult, type WorkspaceUnit } from './helpers.ts';

// M-021.AC-01 (D-08, D-10): `specstral workspace release <ID>` prints the client facts of one release
// unit, one `key: value` line each, in the order of .specstral/architecture/workspace-release.md
// ## Verb, `none` for a fact that the client repo does not use, read at the client default branch
// by the rules of ## Detection, and changes nothing in either repo (runClient compares the client
// refs, index, and config; each test also compares the root status).

// The facts in their order: client-branch, default-branch, remote, merged, tag, version-file,
// changelog, version.
function facts(lines: Record<string, string>): string {
  const keys = ['client-branch', 'default-branch', 'remote', 'merged', 'tag', 'version-file', 'changelog', 'version'];
  return keys.map((k) => `${k}: ${lines[k] ?? 'none'}\n`).join('');
}

// Runs the verb in the root; the client repo and the root work tree are unchanged after it.
function release(ws: WorkspaceUnit, id: string): RunResult {
  const root = sh(ws.root, 'status', '--porcelain', '-uall');
  const head = sh(ws.root, 'rev-parse', 'HEAD');
  const result = runClient(['workspace', 'release', id], ws.root, ws.client);
  assert.equal(sh(ws.root, 'status', '--porcelain', '-uall'), root, 'the root work tree changed');
  assert.equal(sh(ws.root, 'rev-parse', 'HEAD'), head, 'the root HEAD changed');
  return result;
}

function ok(result: RunResult): string {
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

// I-001 shop done: its one milestone M-001 cart done, with these changelog entries in its report.md.
function doneInitiative(entries: string[]): WorkspaceUnit {
  const ws = workspaceUnit();
  write(ws.root, WS_SPEC, read(ws.root, WS_SPEC).replace('\nstatus: defined\n', '\nstatus: done\n'));
  write(ws.root, WS_REPORT, `---\nid: M-001\nchangelog:\n${entries.map((e) => `  - "${e}"\n`).join('')}---\n\n## Checklist\n\n- [x] AC-01: the cart shows the total\n- [x] AC-02: the cart shows zero\n- [x] review\n- [x] verify\n`);
  commitAll(ws.root, 'docs: record the cart');
  return ws;
}

// The quick Q-001 typo in a workspace project, in this state, with these changelog entries.
function quick(entries: string[], status = 'done'): WorkspaceUnit {
  const ws = workspaceUnit();
  const text = wsQuick(ws.root);
  const front = `\nstatus: ${status}\n${entries.length > 0 ? `changelog:\n${entries.map((e) => `  - "${e}"\n`).join('')}` : ''}`;
  write(ws.root, WS_QUICK, text.replace('\nstatus: defined\n', front));
  commitAll(ws.root, 'docs: record the typo fix');
  return ws;
}

const KAC = (sections: string) => `# Changelog\n\nAll notable changes to this project are documented in this file.\n\n## [Unreleased]\n\n${sections}`;
const V142 = '## [1.4.2] - 2026-10-02\n\n### Fixed\n\n- The total skips blank rows.\n\n';
const V130 = '## [1.3.0] - 2026-09-01\n\n### Added\n\n- The total of the cart.\n';

// The client default branch main: v1.3.0 (a lightweight tag), then v1.4.2 (an annotated tag), with
// package.json and a Keep a Changelog CHANGELOG.md at each version; then the client branch with one
// unit commit, checked out.
function released(client: string, branch: string): void {
  clientCommit(client, { 'package.json': '{\n  "name": "shop",\n  "version": "1.3.0"\n}\n', 'CHANGELOG.md': KAC(V130) }, 'chore: release 1.3.0');
  sh(client, 'tag', 'v1.3.0');
  clientCommit(client, { 'package.json': '{\n  "name": "shop",\n  "version": "1.4.2"\n}\n', 'CHANGELOG.md': KAC(`${V142}${V130}`) }, 'chore: release 1.4.2');
  sh(client, 'tag', '-a', 'v1.4.2', '-m', 'v1.4.2');
  sh(client, 'switch', '-q', '-c', branch);
  clientCommit(client, { 'src/cart.ts': 'export const label = "Cart";\n' }, 'fix: name the cart');
}

test('M-021.AC-01: a done quick with a Fixed entry: the client branch, the default branch, no remote, not merged, the patch tag after the highest tag, package.json at the tag version, the Keep a Changelog heading form grouped, and the patch version', () => {
  const ws = quick(['Fixed: the cart label reads Cart.']);
  released(ws.client, WS_QUICK_BRANCH);
  assert.equal(
    ok(release(ws, 'Q-001')),
    facts({ 'client-branch': 'fix/typo', 'default-branch': 'main', remote: 'none', merged: 'no', tag: 'v1.4.2 -> v1.4.3', 'version-file': 'package.json 1.4.2', changelog: 'CHANGELOG.md ## [<version>] - <date> grouped', version: '1.4.2 -> 1.4.3' }),
  );
});

test('M-021.AC-01: a dirty working tree of the client repo changes no fact', () => {
  const ws = quick(['Fixed: the cart label reads Cart.']);
  released(ws.client, WS_QUICK_BRANCH);
  const clean = ok(release(ws, 'Q-001'));
  write(ws.client, 'package.json', '{\n  "name": "shop",\n  "version": "7.7.7"\n}\n');
  write(ws.client, 'CHANGELOG.md', KAC(`## [7.7.7] - 2026-11-01\n\n- A local edit.\n\n${V142}${V130}`));
  write(ws.client, 'VERSION', '7.7.7\n');
  assert.equal(ok(release(ws, 'Q-001')), clean);
  assert.match(clean, /\nversion-file: package\.json 1\.4\.2\n[\s\S]*\nversion: 1\.4\.2 -> 1\.4\.3\n$/);
});

test('M-021.AC-01: the facts are read at the client default branch, not at the client branch tip that holds the client release commit', () => {
  const ws = quick(['Fixed: the cart label reads Cart.']);
  released(ws.client, WS_QUICK_BRANCH);
  clientCommit(ws.client, { 'package.json': '{\n  "name": "shop",\n  "version": "1.4.3"\n}\n', 'CHANGELOG.md': KAC(`## [1.4.3] - 2026-11-30\n\n### Fixed\n\n- The cart label reads Cart.\n\n${V142}${V130}`) }, 'chore: release v1.4.3');
  assert.equal(
    ok(release(ws, 'Q-001')),
    facts({ 'client-branch': 'fix/typo', 'default-branch': 'main', remote: 'none', merged: 'no', tag: 'v1.4.2 -> v1.4.3', 'version-file': 'package.json 1.4.2', changelog: 'CHANGELOG.md ## [<version>] - <date> grouped', version: '1.4.2 -> 1.4.3' }),
  );
});

test('M-021.AC-01: an initiative with an Added entry bumps the minor version, and so does an initiative with only Fixed entries', () => {
  for (const entries of [['Added: the cart shows the total.', 'Fixed: the cart total skips blank rows.'], ['Fixed: the cart total skips blank rows.']]) {
    const ws = doneInitiative(entries);
    released(ws.client, WS_BRANCH);
    assert.equal(
      ok(release(ws, 'I-001')),
      facts({ 'client-branch': 'feat/shop', 'default-branch': 'main', remote: 'none', merged: 'no', tag: 'v1.4.2 -> v1.5.0', 'version-file': 'package.json 1.4.2', changelog: 'CHANGELOG.md ## [<version>] - <date> grouped', version: '1.4.2 -> 1.5.0' }),
      entries.join(' '),
    );
  }
});

test('M-021.AC-01: a Breaking entry bumps the major version from 1.0 on, and the minor version before 1.0', () => {
  const entry = 'Changed: **Breaking:** the cart drops the old total.';
  const major = quick([entry]);
  released(major.client, WS_QUICK_BRANCH);
  assert.match(ok(release(major, 'Q-001')), /\ntag: v1\.4\.2 -> v2\.0\.0\n[\s\S]*\nversion: 1\.4\.2 -> 2\.0\.0\n$/);
  const pre = quick([entry]);
  clientCommit(pre.client, { 'package.json': '{\n  "name": "shop",\n  "version": "0.3.1"\n}\n' }, 'chore: release 0.3.1');
  sh(pre.client, 'tag', 'v0.3.1');
  assert.equal(ok(release(pre, 'Q-001')), facts({ 'client-branch': 'none', 'default-branch': 'main', remote: 'none', merged: 'none', tag: 'v0.3.1 -> v0.4.0', 'version-file': 'package.json 0.3.1', version: '0.3.1 -> 0.4.0' }));
});

test('M-021.AC-01: the next tag keeps the prefix of the highest tag', () => {
  const ws = quick(['Added: the cart total.']);
  sh(ws.client, 'tag', 'app-v1.9.0');
  clientCommit(ws.client, { 'src/cart.ts': 'export const cart = 2;\n' }, 'feat: add the cart');
  sh(ws.client, 'tag', 'app-v2.0.0');
  assert.equal(ok(release(ws, 'Q-001')), facts({ 'client-branch': 'none', 'default-branch': 'main', remote: 'none', merged: 'none', tag: 'app-v2.0.0 -> app-v2.1.0', version: '2.0.0 -> 2.1.0' }));
});

test('M-021.AC-01: a client repo with a package.json and no tag and no changelog makes no versioned release: tag, version file, changelog, and version are none', () => {
  const ws = quick(['Fixed: the cart label reads Cart.']);
  clientCommit(ws.client, { 'package.json': '{\n  "name": "shop",\n  "version": "0.1.0"\n}\n' }, 'chore: add the package file');
  assert.equal(ok(release(ws, 'Q-001')), facts({ 'client-branch': 'none', 'default-branch': 'main', remote: 'none', merged: 'none' }));
});

test('M-021.AC-01: with no tag, the version comes from the newest changelog heading (any file name case), the heading form is flat, and a package.json at another version is not used', () => {
  const ws = quick(['Fixed: the cart label reads Cart.']);
  const changelog = '# Changes\n\n## 1.2.0 - 2026-08-01\n\n- The cart.\n\n## 1.1.0 - 2026-07-01\n\n- The list.\n';
  clientCommit(ws.client, { 'Changelog.md': changelog, 'package.json': '{\n  "name": "shop",\n  "version": "0.0.0"\n}\n' }, 'docs: add the changelog');
  assert.equal(ok(release(ws, 'Q-001')), facts({ 'client-branch': 'none', 'default-branch': 'main', remote: 'none', merged: 'none', changelog: 'Changelog.md ## <version> - <date> flat', version: '1.2.0 -> 1.2.1' }));
});

test('M-021.AC-01: a Cargo.toml version of [package] and a pyproject.toml version of [project] equal to the tag are found', () => {
  const files: Array<[string, string]> = [
    ['Cargo.toml', '[dependencies.serde]\nversion = "9.9.9"\n\n[package]\nname = "shop"\nversion = "1.4.2"\nedition = "2021"\n'],
    ['pyproject.toml', '[build-system]\nrequires = ["hatchling"]\n\n[tool.other]\nversion = "9.9.9"\n\n[project]\nname = "shop"\nversion = "1.4.2"\n'],
  ];
  for (const [file, text] of files) {
    const ws = quick(['Fixed: the cart label reads Cart.']);
    clientCommit(ws.client, { [file]: text }, 'chore: release 1.4.2');
    sh(ws.client, 'tag', 'v1.4.2');
    assert.equal(ok(release(ws, 'Q-001')), facts({ 'client-branch': 'none', 'default-branch': 'main', remote: 'none', merged: 'none', tag: 'v1.4.2 -> v1.4.3', 'version-file': `${file} 1.4.2`, version: '1.4.2 -> 1.4.3' }), file);
  }
});

test('M-021.AC-01: a pom.xml is read at the project version, not at the version of its parent', () => {
  const ws = quick(['Fixed: the cart label reads Cart.']);
  const pom = '<project>\n  <modelVersion>4.0.0</modelVersion>\n  <parent>\n    <groupId>org.example</groupId>\n    <artifactId>base</artifactId>\n    <version>3.2.0</version>\n  </parent>\n  <artifactId>shop</artifactId>\n  <version>1.4.2</version>\n  <dependencies>\n    <dependency>\n      <groupId>org.example</groupId>\n      <artifactId>lib</artifactId>\n      <version>5.0.0</version>\n    </dependency>\n  </dependencies>\n</project>\n';
  clientCommit(ws.client, { 'pom.xml': pom }, 'chore: release 1.4.2');
  sh(ws.client, 'tag', 'v1.4.2');
  assert.equal(ok(release(ws, 'Q-001')), facts({ 'client-branch': 'none', 'default-branch': 'main', remote: 'none', merged: 'none', tag: 'v1.4.2 -> v1.4.3', 'version-file': 'pom.xml 1.4.2', version: '1.4.2 -> 1.4.3' }));
});

test('M-021.AC-01: a tag outside the history of the client default branch does not count, and the next tag is marked exists when the client repo holds it already', () => {
  const ws = quick(['Fixed: the cart label reads Cart.']);
  released(ws.client, WS_QUICK_BRANCH);
  sh(ws.client, 'switch', '-q', '-c', 'release/old', 'v1.3.0');
  clientCommit(ws.client, { 'src/old.ts': 'export const old = 1;\n' }, 'fix: the old line');
  sh(ws.client, 'tag', 'v9.0.0');
  sh(ws.client, 'switch', '-q', WS_QUICK_BRANCH);
  sh(ws.client, 'branch', '-q', '-D', 'release/old');
  assert.match(ok(release(ws, 'Q-001')), /\ntag: v1\.4\.2 -> v1\.4\.3\n[\s\S]*\nversion: 1\.4\.2 -> 1\.4\.3\n$/);
  sh(ws.client, 'tag', '-a', 'v1.4.3', '-m', 'v1.4.3');
  assert.match(ok(release(ws, 'Q-001')), /\ntag: v1\.4\.2 -> v1\.4\.3 exists\n[\s\S]*\nversion: 1\.4\.2 -> 1\.4\.3\n$/);
});

test('M-021.AC-01: merged is yes after the client branch is merged into the client default branch', () => {
  const ws = doneInitiative(['Added: the cart shows the total.']);
  released(ws.client, WS_BRANCH);
  assert.match(ok(release(ws, 'I-001')), /\nmerged: no\n/);
  sh(ws.client, 'switch', '-q', 'main');
  sh(ws.client, 'merge', '-q', '--no-ff', '--no-edit', WS_BRANCH);
  assert.equal(
    ok(release(ws, 'I-001')),
    facts({ 'client-branch': 'feat/shop', 'default-branch': 'main', remote: 'none', merged: 'yes', tag: 'v1.4.2 -> v1.5.0', 'version-file': 'package.json 1.4.2', changelog: 'CHANGELOG.md ## [<version>] - <date> grouped', version: '1.4.2 -> 1.5.0' }),
  );
});

test('M-021.AC-01: a released quick prints its facts too', () => {
  const ws = quick(['Fixed: the cart label reads Cart.'], 'released');
  released(ws.client, WS_QUICK_BRANCH);
  assert.match(ok(release(ws, 'Q-001')), /^client-branch: fix\/typo\n[\s\S]*\ntag: v1\.4\.2 -> v1\.4\.3\n/);
});

test('M-021.AC-01: a GitHub remote prints github, its <owner>/<repo>, and its remote name, never its URL or token; another forge prints other and the remote name; the remote of the client branch comes before origin', () => {
  const ws = quick(['Fixed: the cart label reads Cart.']);
  released(ws.client, WS_QUICK_BRANCH);
  const token = 'ghp_t0kenPart1234567890abcdefXYZ';
  sh(ws.client, 'remote', 'add', 'origin', `https://x-access-token:${token}@github.com/o/r.git`);
  const github = release(ws, 'Q-001');
  assert.equal(
    ok(github),
    facts({ 'client-branch': 'fix/typo', 'default-branch': 'main', remote: 'github o/r origin', merged: 'no', tag: 'v1.4.2 -> v1.4.3', 'version-file': 'package.json 1.4.2', changelog: 'CHANGELOG.md ## [<version>] - <date> grouped', version: '1.4.2 -> 1.4.3' }),
  );
  for (const part of [token, 'x-access-token', 'github.com', 'https:', 'r.git']) assert.ok(!(github.stdout + github.stderr).includes(part), `the output holds ${part}`);
  sh(ws.client, 'remote', 'set-url', 'origin', 'git@github.com:acme/shop.git');
  assert.match(ok(release(ws, 'Q-001')), /\nremote: github acme\/shop origin\n/);
  sh(ws.client, 'remote', 'set-url', 'origin', 'https://gitlab.example.com/acme/shop.git');
  const other = release(ws, 'Q-001');
  assert.match(ok(other), /\nremote: other origin\n/);
  assert.ok(!(other.stdout + other.stderr).includes('gitlab.example.com'), other.stdout);
  sh(ws.client, 'remote', 'add', 'upstream', 'ssh://git@github.com/team/shop.git');
  sh(ws.client, 'config', `branch.${WS_QUICK_BRANCH}.remote`, 'upstream');
  assert.match(ok(release(ws, 'Q-001')), /\nremote: github team\/shop upstream\n/);
});

// The refusals of ## Verb, each with exit 1, its rule, and its next action, on stderr; nothing on stdout.
function refused(result: RunResult, rule: string, next: RegExp): void {
  assert.equal(result.status, 1, `expected a refusal: ${result.stdout}`);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, new RegExp(`^${rule}: [\\s\\S]* Next: `), result.stderr);
  assert.match(result.stderr, next, result.stderr);
}

test('M-021.AC-01: without a workspace: key the verb refuses with rule workspace and names the root release as the next action', () => {
  const ws = doneInitiative(['Added: the cart shows the total.']);
  write(ws.root, '.specstral/config.yaml', read(ws.root, '.specstral/config.yaml').replace(/^workspace: .*\n/m, ''));
  commitAll(ws.root, 'chore: turn off workspace mode');
  refused(release(ws, 'I-001'), 'workspace', /Next: \/specstral:release I-001\b/);
});

test('M-021.AC-01: a broken workspace is refused with its problem and /specstral:setup as the next action', () => {
  const ws = doneInitiative(['Added: the cart shows the total.']);
  rmSync(ws.client, { recursive: true, force: true });
  // No client repo is left to compare: the root alone is unchanged.
  const status = sh(ws.root, 'status', '--porcelain', '-uall');
  refused(run(['workspace', 'release', 'I-001'], ws.root), 'workspace', /missing[\s\S]* Next: \/specstral:setup/);
  assert.equal(sh(ws.root, 'status', '--porcelain', '-uall'), status, 'the root work tree changed');
});

test('M-021.AC-01: the refused client config items are refused with rule workspace-config, each with its fix, and the listed program does not run', () => {
  const ws = doneInitiative(['Added: the cart shows the total.']);
  released(ws.client, WS_BRANCH);
  const dir = tempDir('specstral-trap-');
  const marker = join(dir, 'ran');
  write(dir, 'run.sh', `#!/bin/sh\ntouch '${marker}'\nexit 1\n`);
  chmodSync(join(dir, 'run.sh'), 0o755);
  sh(ws.client, 'config', 'core.sshCommand', join(dir, 'run.sh'));
  sh(ws.client, 'config', 'diff.external', join(dir, 'run.sh'));
  const result = release(ws, 'I-001');
  refused(result, 'workspace-config', /--unset-all core\.sshcommand/);
  assert.match(result.stderr, /--unset-all diff\.external/);
  assert.equal(existsSync(marker), false, 'a client program ran');
});

test('M-021.AC-01: an unknown client default branch is refused with rule workspace-default', () => {
  const ws = doneInitiative(['Added: the cart shows the total.']);
  released(ws.client, WS_BRANCH);
  sh(ws.client, 'branch', 'develop', 'main');
  refused(release(ws, 'I-001'), 'workspace-default', /origin\/HEAD|set-head/);
});

test('M-021.AC-01: an initiative with a milestone that is not done, and a quick that is not done, are refused with rule state and specstral status as the next action', () => {
  const ws = workspaceUnit({ building: true });
  released(ws.client, WS_BRANCH);
  refused(release(ws, 'I-001'), 'state', / Next: specstral status/);
  const q = quick(['Fixed: the cart label reads Cart.'], 'building');
  refused(release(q, 'Q-001'), 'state', / Next: specstral status/);
});

// M-025.AC-01 (D-01, D-02, D-04): `specstral workspace release Q-### Q-### …` prints the facts of the
// set in the order of the one-ID form, then one `quick: <ID> <fix/<slug>, or none> merged:
// <yes|no|none> client-commits: <yes|no>` line per ID in the order given
// (.specstral/architecture/workspace-combined-release.md ## Verb). Each quick lives on its own
// q-###-<slug> root branch (read through git, the root stays on main), and has client commits when
// its Q-###.md lists a full-SHA line in ## Client commits. The client repo is released at v1.2.0
// (an annotated tag, package.json, and a Keep a Changelog CHANGELOG.md). runClient compares the
// client refs, index, and config (risk: a client write before the yes, P×I 6).

interface SetQuick {
  id: string;
  slug: string;
  entry: string;
  status?: string;
  // The fix/<slug> client branch: with one client commit listed in the record (commits), at the
  // client main with no commit of its own and none listed (empty), none at all (none), or with its
  // listed commit and then deleted (deleted).
  client?: 'commits' | 'empty' | 'none' | 'deleted';
}

const V120 = '## [1.2.0] - 2026-08-01\n\n### Added\n\n- The cart.\n';

function quickSet(quicks: SetQuick[]): WorkspaceUnit {
  const ws = workspaceUnit();
  clientCommit(ws.client, { 'package.json': '{\n  "name": "shop",\n  "version": "1.2.0"\n}\n', 'CHANGELOG.md': KAC(V120) }, 'chore: release 1.2.0');
  sh(ws.client, 'tag', '-a', 'v1.2.0', '-m', 'v1.2.0');
  for (const q of quicks) {
    const client = q.client ?? 'commits';
    const commits: string[] = [];
    if (client !== 'none') {
      sh(ws.client, 'switch', '-q', '-c', `fix/${q.slug}`, 'main');
      if (client !== 'empty') commits.push(clientCommit(ws.client, { [`src/${q.slug}.ts`]: `export const done = true;\n` }, `fix: ${q.slug.replace('-', ' ')}`));
      sh(ws.client, 'switch', '-q', 'main');
      if (client === 'deleted') sh(ws.client, 'branch', '-q', '-D', `fix/${q.slug}`);
    }
    sh(ws.root, 'switch', '-q', '-c', `${q.id.toLowerCase()}-${q.slug}`, 'main');
    const record = commits.length > 0 ? `\n## Client commits\n\n${commits.map((c) => `- ${c}: fix: ${q.slug.replace('-', ' ')}\n`).join('')}` : '';
    write(ws.root, `.specstral/quick/${q.id}-${q.slug}.md`, `---\nid: ${q.id}\ntitle: ${q.slug.replace('-', ' ')}\ntype: feature\nrigor: lean\nstatus: ${q.status ?? 'done'}\nchangelog:\n  - "${q.entry}"\n---\n\n## Spec\n\nFix the ${q.slug.replace('-', ' ')}.\n\n### Acceptance criteria\n\n- AC-01: The ${q.slug.replace('-', ' ')} works, when the cart shows.\n${record}`);
    commitAll(ws.root, `docs: record the ${q.slug.replace('-', ' ')}`);
    sh(ws.root, 'switch', '-q', 'main');
  }
  return ws;
}

const LOGIN: SetQuick = { id: 'Q-001', slug: 'login-timeout', entry: 'Fixed: the login times out after 30 minutes.' };
const EXPORT: SetQuick = { id: 'Q-002', slug: 'export-csv', entry: 'Added: the cart exports a CSV file.' };

// Runs the verb with the set in the root; the client repo and the root work tree are unchanged.
function releaseSet(ws: WorkspaceUnit, ids: string[]): RunResult {
  const root = sh(ws.root, 'status', '--porcelain', '-uall');
  const head = sh(ws.root, 'rev-parse', 'HEAD');
  const result = runClient(['workspace', 'release', ...ids], ws.root, ws.client);
  assert.equal(sh(ws.root, 'status', '--porcelain', '-uall'), root, 'the root work tree changed');
  assert.equal(sh(ws.root, 'rev-parse', 'HEAD'), head, 'the root HEAD changed');
  return result;
}

// The facts of a set at v1.2.0 with a minor bump, then its quick: lines.
function setOutput(clientBranch: string, merged: string, quickLines: string[], remote = 'none'): string {
  return `${facts({ 'client-branch': clientBranch, 'default-branch': 'main', remote, merged, tag: 'v1.2.0 -> v1.3.0', 'version-file': 'package.json 1.2.0', changelog: 'CHANGELOG.md ## [<version>] - <date> grouped', version: '1.2.0 -> 1.3.0' })}${quickLines.map((l) => `quick: ${l}\n`).join('')}`;
}

test('M-025.AC-01: two done quicks with client commits, each on its own branch: the client release branch of their slugs in the order given, the highest bump of both (a Fixed and an Added entry: 1.3.0), and one quick: line each', () => {
  const ws = quickSet([LOGIN, EXPORT]);
  assert.equal(sh(ws.root, 'symbolic-ref', '--short', 'HEAD').trim(), 'main');
  assert.equal(
    ok(releaseSet(ws, ['Q-001', 'Q-002'])),
    setOutput('release/login-timeout-export-csv', 'none', ['Q-001 fix/login-timeout merged: no client-commits: yes', 'Q-002 fix/export-csv merged: no client-commits: yes']),
  );
});

test('M-025.AC-01: a set given out of ID order names the slugs and the quick: lines in the order given, with the same version', () => {
  const ws = quickSet([LOGIN, EXPORT]);
  assert.equal(
    ok(releaseSet(ws, ['Q-002', 'Q-001'])),
    setOutput('release/export-csv-login-timeout', 'none', ['Q-002 fix/export-csv merged: no client-commits: yes', 'Q-001 fix/login-timeout merged: no client-commits: yes']),
  );
});

test('M-025.AC-01: with one quick with client commits, client-branch is its fix/<slug>, and the version still takes the highest bump of all the quicks', () => {
  const ws = quickSet([LOGIN, { ...EXPORT, client: 'none' }]);
  assert.equal(
    ok(releaseSet(ws, ['Q-001', 'Q-002'])),
    setOutput('fix/login-timeout', 'no', ['Q-001 fix/login-timeout merged: no client-commits: yes', 'Q-002 none merged: none client-commits: no']),
  );
});

test('M-025.AC-01: with no quick with client commits, client-branch is none, also when a quick has a fix/<slug> branch with no commit of its own', () => {
  const ws = quickSet([{ ...LOGIN, client: 'empty' }, { ...EXPORT, client: 'none' }]);
  assert.equal(
    ok(releaseSet(ws, ['Q-001', 'Q-002'])),
    setOutput('none', 'none', ['Q-001 fix/login-timeout merged: yes client-commits: no', 'Q-002 none merged: none client-commits: no']),
  );
});

test('M-025.AC-01: a quick with client commits whose fix/<slug> branch was deleted keeps its slug in the client release branch, and its quick: line names none', () => {
  const ws = quickSet([LOGIN, { ...EXPORT, client: 'deleted' }]);
  assert.equal(
    ok(releaseSet(ws, ['Q-001', 'Q-002'])),
    setOutput('release/login-timeout-export-csv', 'none', ['Q-001 fix/login-timeout merged: no client-commits: yes', 'Q-002 none merged: none client-commits: yes']),
  );
});

test('M-025.AC-01: with one quick with client commits whose fix/<slug> branch was deleted and one quick without client commits, client-branch is none', () => {
  const ws = quickSet([{ ...LOGIN, client: 'deleted' }, { ...EXPORT, client: 'none' }]);
  assert.equal(
    ok(releaseSet(ws, ['Q-001', 'Q-002'])),
    setOutput('none', 'none', ['Q-001 none merged: none client-commits: yes', 'Q-002 none merged: none client-commits: no']),
  );
});

test('M-025.AC-01: a set of released quicks in the root working tree, their q-###- branches merged into main and deleted, prints the set facts', () => {
  const ws = quickSet([LOGIN, EXPORT]);
  for (const q of [LOGIN, EXPORT]) {
    const branch = `${q.id.toLowerCase()}-${q.slug}`;
    const path = `.specstral/quick/${q.id}-${q.slug}.md`;
    sh(ws.root, 'merge', '-q', '--no-ff', '--no-edit', branch);
    sh(ws.root, 'branch', '-q', '-D', branch);
    write(ws.root, path, read(ws.root, path).replace('\nstatus: done\n', '\nstatus: released\n'));
    assert.match(read(ws.root, path), /\nstatus: released\n/);
    commitAll(ws.root, `chore: release the ${q.slug.replace('-', ' ')}`);
  }
  assert.equal(sh(ws.root, 'branch', '--list', 'q-*').trim(), '');
  assert.equal(
    ok(releaseSet(ws, ['Q-001', 'Q-002'])),
    setOutput('release/login-timeout-export-csv', 'none', ['Q-001 fix/login-timeout merged: no client-commits: yes', 'Q-002 fix/export-csv merged: no client-commits: yes']),
  );
});

test('M-025.AC-01: a set of quicks with only Fixed entries bumps the patch version', () => {
  const ws = quickSet([LOGIN, { ...EXPORT, entry: 'Fixed: the cart export skips blank rows.' }]);
  assert.equal(
    ok(releaseSet(ws, ['Q-001', 'Q-002'])),
    `${facts({ 'client-branch': 'release/login-timeout-export-csv', 'default-branch': 'main', remote: 'none', merged: 'none', tag: 'v1.2.0 -> v1.2.1', 'version-file': 'package.json 1.2.0', changelog: 'CHANGELOG.md ## [<version>] - <date> grouped', version: '1.2.0 -> 1.2.1' })}quick: Q-001 fix/login-timeout merged: no client-commits: yes\nquick: Q-002 fix/export-csv merged: no client-commits: yes\n`,
  );
});

test('M-025.AC-01: a client repo with a GitHub origin prints its remote for a set whose client release branch does not exist yet, and for a set with no client commits', () => {
  const ws = quickSet([LOGIN, EXPORT]);
  sh(ws.client, 'remote', 'add', 'origin', 'git@github.com:acme/shop.git');
  assert.equal(
    ok(releaseSet(ws, ['Q-001', 'Q-002'])),
    setOutput('release/login-timeout-export-csv', 'none', ['Q-001 fix/login-timeout merged: no client-commits: yes', 'Q-002 fix/export-csv merged: no client-commits: yes'], 'github acme/shop origin'),
  );
  const none = quickSet([{ ...LOGIN, client: 'none' }, { ...EXPORT, client: 'none' }]);
  sh(none.client, 'remote', 'add', 'origin', 'git@github.com:acme/shop.git');
  assert.equal(
    ok(releaseSet(none, ['Q-001', 'Q-002'])),
    setOutput('none', 'none', ['Q-001 none merged: none client-commits: no', 'Q-002 none merged: none client-commits: no'], 'github acme/shop origin'),
  );
});

test('M-025.AC-01: merged reads the client release branch and each fix/<slug> against the client default branch: no before the merge, yes after it', () => {
  const ws = quickSet([LOGIN, EXPORT]);
  const branch = 'release/login-timeout-export-csv';
  originHead(ws.client);
  sh(ws.client, 'switch', '-q', '-c', branch, 'main');
  sh(ws.client, 'merge', '-q', '--no-ff', '--no-edit', 'fix/login-timeout');
  sh(ws.client, 'merge', '-q', '--no-ff', '--no-edit', 'fix/export-csv');
  sh(ws.client, 'switch', '-q', 'main');
  assert.equal(
    ok(releaseSet(ws, ['Q-001', 'Q-002'])),
    setOutput(branch, 'no', ['Q-001 fix/login-timeout merged: no client-commits: yes', 'Q-002 fix/export-csv merged: no client-commits: yes']),
  );
  sh(ws.client, 'merge', '-q', '--no-ff', '--no-edit', branch);
  originHead(ws.client);
  assert.equal(
    ok(releaseSet(ws, ['Q-001', 'Q-002'])),
    setOutput(branch, 'yes', ['Q-001 fix/login-timeout merged: yes client-commits: yes', 'Q-002 fix/export-csv merged: yes client-commits: yes']),
  );
});

test('M-025.AC-01: an ID named twice, a quick that is building, and an unknown quick are refused with rule state, one line per failing ID, and specstral status as the next action', () => {
  const ws = quickSet([LOGIN, { ...EXPORT, status: 'building' }]);
  const twice = releaseSet(ws, ['Q-001', 'Q-001']);
  refused(twice, 'state', / Next: specstral status/);
  assert.match(twice.stderr, /\bQ-001\b/);
  const result = releaseSet(ws, ['Q-001', 'Q-002', 'Q-009', 'Q-001']);
  refused(result, 'state', / Next: specstral status/);
  const lines = result.stderr.split('\n');
  for (const [id, other] of [['Q-002', /Q-00[19]/], ['Q-009', /Q-00[12]/], ['Q-001', /Q-00[29]/]] as const) {
    assert.ok(lines.some((l) => l.includes(id) && !other.test(l)), `no line of its own names ${id}: ${result.stderr}`);
  }
});

test('M-025.AC-01: an ID that is not a quick among two or more IDs is a usage error', () => {
  const ws = quickSet([LOGIN, EXPORT]);
  const result = releaseSet(ws, ['Q-001', 'I-001']);
  assert.equal(result.status, 2, result.stderr);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /^usage: [^\n]*\bI-001\b[^\n]*\bnot a quick\b/, result.stderr);
});

test('M-025.AC-01: one ID prints the one-ID facts unchanged, with no quick: line', () => {
  const ws = quickSet([LOGIN, EXPORT]);
  sh(ws.root, 'switch', '-q', 'q-001-login-timeout');
  assert.equal(
    ok(release(ws, 'Q-001')),
    facts({ 'client-branch': 'fix/login-timeout', 'default-branch': 'main', remote: 'none', merged: 'no', tag: 'v1.2.0 -> v1.2.1', 'version-file': 'package.json 1.2.0', changelog: 'CHANGELOG.md ## [<version>] - <date> grouped', version: '1.2.0 -> 1.2.1' }),
  );
});

test('M-021.AC-01: an ID that is not an initiative or a quick is a usage error', () => {
  const ws = doneInitiative(['Added: the cart shows the total.']);
  for (const id of ['M-001', 'R-001', 'shop']) {
    const result = release(ws, id);
    assert.equal(result.status, 2, result.stderr);
    assert.equal(result.stdout, '');
    // The usage error names the argument, not the verb: the verb exists.
    assert.match(result.stderr, new RegExp(`^usage: [^\\n]*\\b${id}\\b`), result.stderr);
    assert.doesNotMatch(result.stderr, /unknown verb/, result.stderr);
  }
});

