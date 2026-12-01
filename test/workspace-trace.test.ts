import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { WS_BRANCH, WS_QUICK_BRANCH, clientCommit, clientRepo, literal, originHead, run, runClient, sh, workspaceUnit, wsQuick, type RunResult, type WorkspaceUnit } from './helpers.ts';

// M-019 D-07, D-26: the client repo has no hook, so `check <ID>` is the backstop before the push:
// rule workspace-trace reports each commit of the unit's client range (from the merge base with the
// client default branch to the client branch) whose message holds a Specstral ID (also in a Refs:
// line) or the word specstral, or whose diff adds a Specstral file, a managed-block line, or a
// secret file; and each client branch named like a root unit branch. A Refs: line with no
// Specstral ID, a client convention, passes.

// M-001 building, with the client branch feat/shop made from main, and the client default branch
// known (origin/HEAD at main), as in a clone.
function unitBranch(): WorkspaceUnit {
  const ws = workspaceUnit({ building: true });
  originHead(ws.client);
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  return ws;
}

function check(ws: WorkspaceUnit, id = 'M-001'): RunResult {
  return runClient(['check', id], ws.root, ws.client);
}

// The workspace-trace errors of a check output.
const traces = (result: RunResult) => result.stdout.split('\n').filter((l) => /^error \S+ workspace-trace: /.test(l));
// The message of an issue line: after the rule, before the Next: action.
const message = (line: string) => line.replace(/^error \S+ workspace-trace: /, '').replace(/ Next: .*$/, '');
// The reason that names a client branch named like a Specstral unit branch (the AC-05 text).
const ROOT_BRANCH_REASON = /named like a Specstral unit branch/i;

const CASES: Array<{ name: string; files: Record<string, string>; text: string; reason: RegExp }> = [
  { name: 'a message with a full AC ID', files: { 'src/cart.js': 'export {};\n' }, text: 'feat: add the cart for M-019.AC-01', reason: /M-019\.AC-01/ },
  { name: 'a message with a Refs: line that names a Specstral ID', files: { 'src/cart.js': 'export {};\n' }, text: 'feat: add the cart\n\nRefs: Q-004', reason: /Q-004/ },
  { name: 'a message with a bare unit ID', files: { 'src/cart.js': 'export {};\n' }, text: 'fix: the cart total (Q-004)', reason: /Q-004/ },
  { name: 'a message with a bare AC ID', files: { 'src/cart.js': 'export {};\n' }, text: 'test: cover AC-01 of the cart', reason: /\bAC-01\b/ },
  { name: 'a message with a bare task ID', files: { 'src/cart.js': 'export {};\n' }, text: 'feat: the cart for T-03', reason: /\bT-03\b/ },
  { name: 'a message with a bare finding ID', files: { 'src/cart.js': 'export {};\n' }, text: 'fix: the total, as F-12 asks', reason: /\bF-12\b/ },
  { name: 'a message with a bare decision ID', files: { 'src/cart.js': 'export {};\n' }, text: 'refactor: split the cart by D-04', reason: /\bD-04\b/ },
  { name: 'a message with the word specstral in any case', files: { 'src/cart.js': 'export {};\n' }, text: 'chore: tidy the cart after the SpecStral review', reason: /\bword\b[^;]*specstral/i },
  { name: 'a diff that adds a Specstral file', files: { '.specstral/x.md': '# Notes\n' }, text: 'docs: add the notes', reason: /\.specstral\/x\.md/ },
  { name: 'a diff that adds a managed-block line', files: { 'AGENTS.md': '# Agents\n\n<!-- specstral:start -->\n- Read the notes.\n<!-- specstral:end -->\n' }, text: 'docs: add the agent notes', reason: /AGENTS\.md/ },
  { name: 'a diff that adds a secret file', files: { '.env': 'API_URL=http://localhost:3000\n' }, text: 'chore: add the local settings', reason: /\.env\b/ },
];

for (const c of CASES) {
  test(`M-019.AC-05: check reports one workspace-trace error that names the client commit and the reason: ${c.name}`, () => {
    const ws = unitBranch();
    const commit = clientCommit(ws.client, c.files, c.text);
    const result = check(ws);
    assert.equal(result.status, 1, result.stdout);
    const errors = traces(result);
    assert.equal(errors.length, 1, result.stdout);
    assert.ok(message(errors[0]!).includes(commit.slice(0, 12)), `the commit is not named: ${errors[0]}`);
    assert.match(message(errors[0]!), c.reason);
  });
}

for (const branch of ['q-004-fix', 'i-001-shop', 'r-002-explore-cart', 'specstral-setup']) {
  test(`M-019.AC-05: check reports one workspace-trace error that names the client branch ${branch}, named like a Specstral unit branch, and the reason`, () => {
    const ws = unitBranch();
    clientCommit(ws.client, { 'src/cart.js': 'export {};\n' }, 'feat: add the cart');
    sh(ws.client, 'branch', branch, 'main');
    const result = check(ws);
    assert.equal(result.status, 1, result.stdout);
    const errors = traces(result);
    assert.equal(errors.length, 1, result.stdout);
    assert.match(message(errors[0]!), new RegExp(`(?:^|\\s)${literal(branch)}(?=[\\s,.;:)]|$)`));
    assert.match(message(errors[0]!), ROOT_BRANCH_REASON);
  });
}

test('M-019.AC-05: a client branch that only starts like a unit branch name is not reported', () => {
  const ws = unitBranch();
  clientCommit(ws.client, { 'src/cart.js': 'export {};\n' }, 'feat: add the cart');
  for (const branch of ['issue-123', 'quick-004-fix', 'specstral-setup-notes']) sh(ws.client, 'branch', branch, 'main');
  assert.deepEqual(traces(check(ws)), []);
});

test('M-019.AC-05: a Refs: line with no Specstral ID, a client convention, gives none; a Refs: line that also names a Specstral ID gives one that names the ID', () => {
  const ws = unitBranch();
  clientCommit(ws.client, { 'src/cart.js': 'export {};\n' }, 'fix: the cart total\n\nRefs: #12');
  clientCommit(ws.client, { 'src/promo.js': 'export {};\n' }, 'feat: add the promo banner\n\nrefs: SHOP-123');
  assert.deepEqual(traces(check(ws)), []);
  const flagged = clientCommit(ws.client, { 'src/pay.js': 'export {};\n' }, 'feat: add the payment\n\nRefs: #13, M-019');
  const errors = traces(check(ws));
  assert.equal(errors.length, 1, errors.join('\n'));
  assert.ok(message(errors[0]!).includes(flagged.slice(0, 12)), errors[0]);
  assert.match(message(errors[0]!), /\bM-019\b/);
});

test('M-019.AC-05: workspace-trace reads only the unit range, the messages, and the paths: a clean branch, an ID before the merge base, and an ID in file content give none', () => {
  const ws = workspaceUnit({ building: true });
  clientCommit(ws.client, { 'src/total.js': 'export {};\n' }, 'fix: the total for M-019.AC-01\n\nRefs: Q-004');
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  clientCommit(ws.client, { 'src/cart.js': '// The ticket text: M-019.AC-01, Refs: Q-004, specstral.\nexport {};\n' }, 'feat: add the cart');
  assert.deepEqual(traces(check(ws)), [], 'a clean branch');
  const flagged = clientCommit(ws.client, { 'src/cart.js': 'export const cart = [];\n' }, 'feat: fill the cart\n\nRefs: Q-004');
  const errors = traces(check(ws));
  assert.equal(errors.length, 1, errors.join('\n'));
  assert.ok(message(errors[0]!).includes(flagged.slice(0, 12)), errors[0]);
});

test('M-019.AC-05: the unit range starts at the merge base with the target of origin/HEAD: a commit of the client default branch that main lacks gives none', () => {
  const ws = workspaceUnit({ building: true });
  sh(ws.client, 'switch', '-q', '-c', 'trunk');
  clientCommit(ws.client, { 'src/total.js': 'export {};\n' }, 'fix: apply D-12 of the team log');
  originHead(ws.client, 'trunk');
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  sh(ws.client, 'branch', '-q', '-D', 'trunk');
  clientCommit(ws.client, { 'src/cart.js': 'export {};\n' }, 'feat: add the cart');
  assert.deepEqual(traces(check(ws)), []);
  const flagged = clientCommit(ws.client, { 'src/pay.js': 'export {};\n' }, 'feat: add the payment for Q-004');
  const errors = traces(check(ws));
  assert.equal(errors.length, 1, errors.join('\n'));
  assert.ok(message(errors[0]!).includes(flagged.slice(0, 12)), errors[0]);
});

test('M-019.AC-05: in a new client repo with no default branch, the unit range is the whole client branch, its first commit included', () => {
  const ws = workspaceUnit({ building: true });
  rmSync(join(ws.client, '.git'), { recursive: true, force: true });
  rmSync(join(ws.client, 'src'), { recursive: true, force: true });
  clientRepo(ws.client, false);
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  const first = clientCommit(ws.client, { 'src/cart.js': 'export {};\n' }, 'feat: add the cart for M-019.AC-01');
  clientCommit(ws.client, { 'src/pay.js': 'export {};\n' }, 'feat: add the payment');
  const errors = traces(check(ws));
  assert.equal(errors.length, 1, errors.join('\n'));
  assert.ok(message(errors[0]!).includes(first.slice(0, 12)), errors[0]);
  assert.match(message(errors[0]!), /M-019\.AC-01/);
});

test('M-019.AC-05: check of a quick reports a commit of its client branch fix/<slug>, naming the commit, and not a commit of the milestone branch', () => {
  const ws = workspaceUnit({ building: true });
  originHead(ws.client);
  wsQuick(ws.root);
  const building = run(['set', 'Q-001', 'building'], ws.root);
  assert.equal(building.status, 0, building.stderr);
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  clientCommit(ws.client, { 'src/cart.js': 'export {};\n' }, 'feat: add the cart for M-001');
  sh(ws.client, 'switch', '-q', '-c', WS_QUICK_BRANCH, 'main');
  const flagged = clientCommit(ws.client, { 'src/label.js': 'export {};\n' }, 'fix: the cart label (Q-001)');
  const errors = traces(check(ws, 'Q-001'));
  assert.equal(errors.length, 1, errors.join('\n'));
  assert.ok(message(errors[0]!).includes(flagged.slice(0, 12)), errors[0]);
  assert.match(message(errors[0]!), /\bQ-001\b/);
});
