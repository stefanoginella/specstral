import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WS_BRANCH, clientCommit, runClient, sh, workspaceUnit, type RunResult, type WorkspaceUnit } from './helpers.ts';

// M-019 D-07: the client repo has no hook, so `check <ID>` is the backstop before the push: rule
// workspace-trace reports each commit of the unit's client range (from the merge base with the client
// default branch to the client branch) whose message holds a Specstral ID, a Refs: line, or the word
// specstral, or whose diff adds a Specstral file, a managed-block line, or a secret file; and each
// client branch named like a root unit branch.

// M-001 building, with the client branch feat/shop made from main.
function unitBranch(): WorkspaceUnit {
  const ws = workspaceUnit({ building: true });
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  return ws;
}

function check(ws: WorkspaceUnit): RunResult {
  return runClient(['check', 'M-001'], ws.root, ws.client);
}

// The workspace-trace errors of a check output.
const traces = (result: RunResult) => result.stdout.split('\n').filter((l) => /^error \S+ workspace-trace: /.test(l));
// The message of an issue line: after the rule, before the Next: action.
const message = (line: string) => line.replace(/^error \S+ workspace-trace: /, '').replace(/ Next: .*$/, '');

const CASES: Array<{ name: string; files: Record<string, string>; text: string; reason: RegExp }> = [
  { name: 'a message with a full AC ID', files: { 'src/cart.js': 'export {};\n' }, text: 'feat: add the cart for M-019.AC-01', reason: /M-019\.AC-01|\bID\b/ },
  { name: 'a message with a Refs: line', files: { 'src/cart.js': 'export {};\n' }, text: 'feat: add the cart\n\nRefs: Q-004', reason: /Refs/ },
  { name: 'a message with a bare unit ID', files: { 'src/cart.js': 'export {};\n' }, text: 'fix: the cart total (Q-004)', reason: /Q-004|\bID\b/ },
  { name: 'a message with the word specstral', files: { 'src/cart.js': 'export {};\n' }, text: 'chore: tidy the cart after the specstral review', reason: /specstral/i },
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
    assert.ok(message(errors[0]!).includes(commit.slice(0, 7)), `the commit is not named: ${errors[0]}`);
    assert.match(message(errors[0]!), c.reason);
  });
}

test('M-019.AC-05: check reports one workspace-trace error that names a client branch named like a Specstral unit branch', () => {
  const ws = unitBranch();
  clientCommit(ws.client, { 'src/cart.js': 'export {};\n' }, 'feat: add the cart');
  sh(ws.client, 'branch', 'q-004-fix', 'main');
  const result = check(ws);
  assert.equal(result.status, 1, result.stdout);
  const errors = traces(result);
  assert.equal(errors.length, 1, result.stdout);
  assert.match(message(errors[0]!), /q-004-fix/);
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
  assert.ok(message(errors[0]!).includes(flagged.slice(0, 7)), errors[0]);
});
