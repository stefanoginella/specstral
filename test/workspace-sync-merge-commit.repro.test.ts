import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WS_BRANCH, WS_REPORT, clientCommit, commitAll, run, runClient, sh, workspaceUnit, write, wsReport, type WorkspaceUnit } from './helpers.ts';

// F-01 repro: the D-09 quick sync (plugin/references/release-workspace.md ## Order step 5) and the
// client step 1 merge (step 1) leave a merge commit on feat/<initiative slug> that no record lists
// in ## Client commits; the start gate (src/commands/set.ts workspaceStart) then refuses the next
// milestone of the initiative with workspace-branch.

const M002 = '.specstral/initiatives/I-001-shop/milestones/M-002-checkout/spec.md';

// I-001 shop with M-001 (its client commit on feat/shop, listed in its report.md) and M-002
// approved; the client repo back on main.
function initiativeWithListedCommit(): { ws: WorkspaceUnit; cart: string } {
  const ws = workspaceUnit();
  write(ws.root, '.specstral/initiatives/I-001-shop/plan.md', '---\nid: I-001\ntitle: shop\nstatus: active\n---\n\n## Milestones\n\n| ID | Slug | Type | Rigor | Goal | Scope sketch |\n|---|---|---|---|---|---|\n| M-001 | cart | | | → spec.md | |\n| M-002 | checkout | | | → spec.md | |\n');
  write(ws.root, M002, '---\nid: M-002\ntitle: checkout\ntype: feature\nrigor: lean\nuat: no\nstatus: planned\n---\n\n## Acceptance criteria\n\n- AC-01: The checkout shows the total, when the cart has an item.\n');
  const approve = run(['set', 'M-002', 'defined', '--approve'], ws.root);
  assert.equal(approve.status, 0, approve.stderr);
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  const cart = clientCommit(ws.client, { 'src/cart.ts': 'export {};\n' }, 'feat: add the cart');
  sh(ws.client, 'switch', '-q', 'main');
  write(ws.root, WS_REPORT, wsReport([`${cart}: feat: add the cart`]));
  commitAll(ws.root, 'docs: record the cart commit');
  return { ws, cart };
}

test('F-01: after a quick release and its D-09 sync of feat/<initiative slug>, set building of the next milestone of the initiative passes', () => {
  const { ws } = initiativeWithListedCommit();
  sh(ws.client, 'switch', '-q', '-c', 'fix/typo');
  clientCommit(ws.client, { 'src/label.ts': "export const label = 'Cart';\n" }, 'fix: correct the cart label');
  sh(ws.client, 'switch', '-q', 'main');
  sh(ws.client, 'merge', '-q', '--no-ff', '--no-edit', 'fix/typo');
  sh(ws.client, 'switch', '-q', WS_BRANCH);
  sh(ws.client, 'merge', '-q', '--no-edit', 'main');
  const sync = sh(ws.client, 'rev-parse', 'HEAD').trim();
  sh(ws.client, 'switch', '-q', 'main');
  const result = runClient(['set', 'M-002', 'building'], ws.root, ws.client);
  assert.equal(result.status, 0, `sync merge ${sync.slice(0, 12)}: exit ${result.status}: ${result.stderr}`);
});

test('F-01: after client step 1 of an initiative release merged the default branch into feat/<slug> and the release stopped, set building of a new milestone passes', () => {
  const { ws } = initiativeWithListedCommit();
  clientCommit(ws.client, { 'README.md': '# Shop\n' }, 'docs: add the readme');
  sh(ws.client, 'switch', '-q', WS_BRANCH);
  sh(ws.client, 'merge', '-q', '--no-edit', 'main');
  const step1 = sh(ws.client, 'rev-parse', 'HEAD').trim();
  sh(ws.client, 'switch', '-q', 'main');
  const result = runClient(['set', 'M-002', 'building'], ws.root, ws.client);
  assert.equal(result.status, 0, `step-1 merge ${step1.slice(0, 12)}: exit ${result.status}: ${result.stderr}`);
});
