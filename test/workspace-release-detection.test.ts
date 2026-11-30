import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WS_QUICK, WS_SPEC, clientCommit, commitAll, read, runClient, sh, workspaceUnit, write, wsQuick, type RunResult, type WorkspaceUnit } from './helpers.ts';

// M-021.AC-01 edges of `specstral workspace release <ID>` (.specstral/architecture/workspace-release.md
// ## Verb and ## Detection) that the AC test file does not pin: the semver order of tags, the version
// file parsers and sources, the changelog heading rules, the minor bumps of a quick, and the state
// refusals and their order.

// The quick Q-001 typo in a workspace project, in this state, with these changelog entries.
function quick(entries: string[], status = 'done'): WorkspaceUnit {
  const ws = workspaceUnit();
  const front = `\nstatus: ${status}\n${entries.length > 0 ? `changelog:\n${entries.map((e) => `  - "${e}"\n`).join('')}` : ''}`;
  write(ws.root, WS_QUICK, wsQuick(ws.root).replace('\nstatus: defined\n', front));
  commitAll(ws.root, 'docs: record the typo fix');
  return ws;
}

const FIXED = 'Fixed: the cart label reads Cart.';
const release = (ws: WorkspaceUnit, id = 'Q-001') => runClient(['workspace', 'release', id], ws.root, ws.client);

function ok(result: RunResult): string {
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

function fact(out: string, key: string): string {
  return out.split('\n').find((l) => l.startsWith(`${key}: `)) ?? `${key}: (missing)\n${out}`;
}

function refused(result: RunResult, rule: string): string {
  assert.equal(result.status, 1, `expected ${rule}: ${result.stdout}`);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, new RegExp(`^${rule}: `), result.stderr);
  return result.stderr;
}

test('M-021.AC-01: the latest tag is the highest by semver, not by name, with a multi-digit major, and a suffixed tag does not count', () => {
  const ws = quick([FIXED]);
  for (const tag of ['v1.9.0', 'v1.10.0', 'v2.0.0-rc.1']) {
    clientCommit(ws.client, { 'src/app.ts': `export const at = '${tag}';\n` }, 'fix: the next line');
    sh(ws.client, 'tag', tag);
  }
  const before = ok(release(ws));
  assert.equal(fact(before, 'tag'), 'tag: v1.10.0 -> v1.10.1');
  assert.equal(fact(before, 'version'), 'version: 1.10.0 -> 1.10.1');
  for (const tag of ['v9.5.0', 'v10.0.0', 'v10.1.0+build.7']) {
    clientCommit(ws.client, { 'src/app.ts': `export const at = '${tag}';\n` }, 'fix: the next line');
    sh(ws.client, 'tag', tag);
  }
  assert.equal(fact(ok(release(ws)), 'tag'), 'tag: v10.0.0 -> v10.0.1');
});

test('M-021.AC-01: each other version file of ## Detection is found by its parser at the tag version', () => {
  const files: Array<[string, string]> = [
    ['composer.json', '{\n  "name": "acme/shop",\n  "require": { "php": ">=8.1" },\n  "version": "1.4.2"\n}\n'],
    ['pubspec.yaml', 'name: shop\nenvironment:\n  sdk: ">=3.0.0 <4.0.0"\n  version: 9.9.9\nversion: "1.4.2" # the app\n'],
    ['mix.exs', 'defmodule Shop.MixProject do\n  def project do\n    [app: :shop, version: "1.4.2", elixir: "~> 1.15"]\n  end\nend\n'],
    ['Chart.yaml', 'apiVersion: v2\nname: shop\nversion: 1.4.2\nappVersion: "9.9.9"\n'],
    ['VERSION', '1.4.2\n'],
    ['version.txt', '  1.4.2  \n'],
  ];
  for (const [file, text] of files) {
    const ws = quick([FIXED]);
    clientCommit(ws.client, { [file]: text }, 'chore: release 1.4.2');
    sh(ws.client, 'tag', 'v1.4.2');
    assert.equal(fact(ok(release(ws)), 'version-file'), `version-file: ${file} 1.4.2`, file);
  }
});

test('M-021.AC-01: with no tag, a version file at the newest changelog heading version is in use, and one at the next version is not', () => {
  const ws = quick([FIXED]);
  clientCommit(ws.client, { 'CHANGELOG.md': '# Changelog\n\n## 1.2.0 - 2026-08-01\n\n- The cart.\n', 'package.json': '{\n  "version": "1.2.1"\n}\n', 'VERSION': '1.2.0\n' }, 'chore: release 1.2.0');
  const out = ok(release(ws));
  assert.equal(fact(out, 'version-file'), 'version-file: VERSION 1.2.0');
  assert.equal(fact(out, 'version'), 'version: 1.2.0 -> 1.2.1');
});

test('M-021.AC-01: the newest changelog heading skips fenced headings and longer dotted numbers, and may be a level-1 heading', () => {
  const ws = quick([FIXED]);
  const changelog = [
    '# Changelog',
    '',
    '~~~md',
    '```',
    '## [8.8.8] - 2026-10-01',
    '~~~',
    '',
    '```',
    '## [9.9.9] - 2026-11-01',
    '```',
    '',
    '## 1.2.3.4 build notes',
    '',
    '# v1.2.0 (2026-08-01)',
    '',
    '- The cart.',
    '',
  ].join('\n');
  clientCommit(ws.client, { 'CHANGELOG.md': changelog }, 'docs: add the changelog');
  const out = ok(release(ws));
  assert.equal(fact(out, 'changelog'), 'changelog: CHANGELOG.md # v<version> (<date>) flat');
  assert.equal(fact(out, 'version'), 'version: 1.2.0 -> 1.2.1');
});

test('M-021.AC-01: a Changed, Deprecated, or Removed entry of a quick bumps the minor version', () => {
  for (const kind of ['Changed', 'Deprecated', 'Removed']) {
    const ws = quick([FIXED, `${kind}: the old cart total.`]);
    sh(ws.client, 'tag', 'v1.4.2');
    assert.equal(fact(ok(release(ws)), 'tag'), 'tag: v1.4.2 -> v1.5.0', kind);
  }
});

test('M-021.AC-01: a released initiative prints its facts', () => {
  const ws = workspaceUnit();
  const plan = '.specstral/initiatives/I-001-shop/plan.md';
  write(ws.root, plan, read(ws.root, plan).replace('\nstatus: active\n', '\nstatus: released\n'));
  write(ws.root, WS_SPEC, read(ws.root, WS_SPEC).replace('\nstatus: defined\n', '\nstatus: released\n'));
  commitAll(ws.root, 'chore: release the shop');
  sh(ws.client, 'tag', 'v1.4.2');
  const out = ok(release(ws, 'I-001'));
  assert.equal(fact(out, 'tag'), 'tag: v1.4.2 -> v1.5.0');
});

test('M-021.AC-01: an initiative with no milestones is refused with rule state, and an unknown unit with rule unknown-unit', () => {
  const ws = workspaceUnit();
  write(ws.root, '.specstral/initiatives/I-002-blog/plan.md', '---\nid: I-002\ntitle: blog\nstatus: active\n---\n\n## Milestones\n\n| ID | Slug | Type | Rigor | Goal | Scope sketch |\n|---|---|---|---|---|---|\n');
  commitAll(ws.root, 'docs: plan the blog');
  assert.match(refused(release(ws, 'I-002'), 'state'), /I-002 has no milestones[\s\S]* Next: specstral status/);
  assert.match(refused(release(ws, 'Q-009'), 'unknown-unit'), /Q-009 is not in this working tree/);
});

test('M-021.AC-01: an initiative with an open plan row is refused with rule state, though its milestones are done', () => {
  const ws = workspaceUnit();
  const plan = '.specstral/initiatives/I-001-shop/plan.md';
  write(ws.root, plan, `${read(ws.root, plan)}| M-002 | checkout | feature | lean | Pay for the cart | card payment |\n`);
  write(ws.root, WS_SPEC, read(ws.root, WS_SPEC).replace(/\nstatus: \w+\n/, '\nstatus: done\n'));
  commitAll(ws.root, 'docs: plan the checkout');
  assert.match(refused(release(ws, 'I-001'), 'state'), /I-001 has milestones that are not done: M-002 \(a row\)\./);
});

test('M-021.AC-01: the first refusal in the order of ## Verb wins: workspace, workspace-config, workspace-default, then state', () => {
  const ws = quick([FIXED], 'building');
  const config = read(ws.root, '.specstral/config.yaml');
  sh(ws.client, 'config', 'core.pager', 'less');
  sh(ws.client, 'branch', 'develop', 'main');
  write(ws.root, '.specstral/config.yaml', config.replace(/^workspace: .*\n/m, ''));
  refused(release(ws), 'workspace');
  write(ws.root, '.specstral/config.yaml', config);
  refused(release(ws), 'workspace-config');
  sh(ws.client, 'config', '--unset', 'core.pager');
  refused(release(ws), 'workspace-default');
  sh(ws.client, 'branch', '-D', 'develop');
  refused(release(ws), 'state');
});
