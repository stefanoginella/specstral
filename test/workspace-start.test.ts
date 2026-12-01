import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WS_BRANCH, WS_QUICK, WS_QUICK_BRANCH, WS_REPORT, WS_SPEC, clientCommit, literal, originHead, read, run, runClient, sh, workspaceUnit, write, wsQuick, wsQuickRecord, wsReport, type RunResult, type WorkspaceUnit } from './helpers.ts';

// M-019 D-09, D-10, D-25: `set <ID> building` starts every build and quick, also a resume, so it is
// the gate before the first client write, also with --ac-tests: it refuses a client repo with
// uncommitted changes, naming each changed file, and a client branch of the unit's name that holds
// a commit past the client default branch that no record of the unit lists (for a milestone, the
// record of any milestone of its initiative) and that is no recorded AC-test commit of the unit,
// naming the branch; it never stashes, resets, or switches, so the client repo stays as it was.

function setBuilding(ws: WorkspaceUnit, id = 'M-001'): RunResult {
  return runClient(['set', id, 'building'], ws.root, ws.client);
}

function setAcTests(ws: WorkspaceUnit): RunResult {
  return runClient(['set', 'M-001', 'building', '--ac-tests'], ws.root, ws.client);
}

function refusal(result: RunResult): string {
  assert.equal(result.status, 1, `expected a refusal: ${result.stdout}`);
  assert.match(result.stderr, /^\S+: [\s\S]* Next: /);
  return result.stderr;
}

function passes(result: RunResult): void {
  assert.equal(result.status, 0, result.stderr);
}

// The refusal names the client branch.
function namesBranch(stderr: string, branch: string): void {
  assert.match(stderr, new RegExp(`(?:^|[\\s(])${literal(branch)}(?=[\\s,.;:)]|$)`, 'm'));
}

// The client files that a refusal names, one per line, with the workspace prefix.
const namedFiles = (stderr: string) => stderr.split('\n').filter((l) => l.startsWith('workspace/')).sort();

test('M-019.AC-07: set building refuses a client repo with uncommitted changes, names each changed file, and leaves the changes as they are', () => {
  const ws = workspaceUnit();
  const changed = 'export const total = (a: number, b: number) => a + b + 1;\n';
  write(ws.client, 'src/app.ts', changed);
  write(ws.client, 'notes.md', '# Notes\n');
  const stderr = refusal(setBuilding(ws));
  assert.match(stderr, /(?:workspace\/)?src\/app\.ts/);
  assert.match(stderr, /(?:workspace\/)?notes\.md/);
  assert.equal(read(ws.client, 'src/app.ts'), changed);
  assert.equal(read(ws.client, 'notes.md'), '# Notes\n');
  assert.match(read(ws.root, WS_SPEC), /\nstatus: defined\n/);
});

test('M-019.AC-07: set building names each changed file of a staged rename and of an untracked file after it, each by its path with the workspace prefix', () => {
  const ws = workspaceUnit();
  sh(ws.client, 'mv', 'src/app.ts', 'src/total.ts');
  write(ws.client, 'notes.md', '# Notes\n');
  const files = namedFiles(refusal(setBuilding(ws)));
  assert.ok(files.includes('workspace/src/total.ts'), files.join('\n'));
  assert.ok(files.includes('workspace/notes.md'), files.join('\n'));
  for (const file of files) assert.ok(['workspace/src/total.ts', 'workspace/src/app.ts', 'workspace/notes.md'].includes(file), `not a changed file: ${file}`);
});

test('M-019.AC-07: set building passes a clean client repo on another branch, refuses an existing client branch of the unit name that the unit record lists no commit of, naming it, and passes once the record lists a commit', () => {
  const ws = workspaceUnit();
  // The client default branch is known (origin/HEAD), as in a clone, so another branch is no
  // refusal of its own.
  originHead(ws.client);
  sh(ws.client, 'switch', '-q', '-c', 'spike');
  const first = setBuilding(ws);
  assert.equal(first.status, 0, first.stderr);
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  const commit = clientCommit(ws.client, { 'src/cart.ts': 'export {};\n' }, 'feat: add the cart');
  sh(ws.client, 'switch', '-q', 'spike');
  write(ws.root, WS_REPORT, wsReport([]));
  assert.match(refusal(setBuilding(ws)), new RegExp(WS_BRANCH.replace('/', '\\/')));
  write(ws.root, WS_REPORT, wsReport([`${commit}: feat: add the cart`]));
  const listed = setBuilding(ws);
  assert.equal(listed.status, 0, listed.stderr);
});

test('M-019.AC-07: set building refuses the client branch when it holds a commit past the default branch that no record lists, also when the record lists another commit of it, naming the branch', () => {
  const ws = workspaceUnit();
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  const listed = clientCommit(ws.client, { 'src/cart.ts': 'export {};\n' }, 'feat: add the cart');
  const other = clientCommit(ws.client, { 'src/promo.ts': 'export {};\n' }, 'feat: add the promo banner');
  write(ws.root, WS_REPORT, wsReport([`${listed}: feat: add the cart`]));
  namesBranch(refusal(setBuilding(ws)), WS_BRANCH);
  assert.match(read(ws.root, WS_SPEC), /\nstatus: defined\n/);
  write(ws.root, WS_REPORT, wsReport([`${listed}: feat: add the cart`, `${other}: feat: add the promo banner`]));
  passes(setBuilding(ws));
});

test('M-019.AC-07: set building passes a client branch of the unit name with no commit past the client default branch', () => {
  const ws = workspaceUnit();
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  passes(setBuilding(ws));
});

test('M-019.AC-07: set building passes a second milestone of the initiative on the shared client branch whose commit the first milestone record lists', () => {
  const ws = workspaceUnit();
  write(ws.root, '.specstral/initiatives/I-001-shop/plan.md', '---\nid: I-001\ntitle: shop\nstatus: active\n---\n\n## Milestones\n\n| ID | Slug | Type | Rigor | Goal | Scope sketch |\n|---|---|---|---|---|---|\n| M-001 | cart | | | → spec.md | |\n| M-002 | checkout | | | → spec.md | |\n');
  write(ws.root, '.specstral/initiatives/I-001-shop/milestones/M-002-checkout/spec.md', '---\nid: M-002\ntitle: checkout\ntype: feature\nrigor: lean\nuat: no\nstatus: planned\n---\n\n## Acceptance criteria\n\n- AC-01: The checkout shows the total, when the cart has an item.\n');
  const approve = run(['set', 'M-002', 'defined', '--approve'], ws.root);
  assert.equal(approve.status, 0, approve.stderr);
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  const commit = clientCommit(ws.client, { 'src/cart.ts': 'export {};\n' }, 'feat: add the cart');
  sh(ws.client, 'switch', '-q', 'main');
  write(ws.root, WS_REPORT, wsReport([`${commit}: feat: add the cart`]));
  passes(setBuilding(ws, 'M-002'));
  // A commit of the shared branch that no record of the initiative lists still refuses.
  sh(ws.client, 'switch', '-q', WS_BRANCH);
  clientCommit(ws.client, { 'src/pay.ts': 'export {};\n' }, 'feat: add the payment');
  sh(ws.client, 'switch', '-q', 'main');
  namesBranch(refusal(setBuilding(ws, 'M-002')), WS_BRANCH);
});

test('M-019.AC-07: on a resume, set building passes a client branch that holds only the recorded AC-test commit of the unit, before its ## Client commits line', () => {
  const ws = workspaceUnit({ building: true });
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  const commit = clientCommit(ws.client, { 'test/cart.test.js': "test('cart shows the total', () => { throw new Error('red'); });\n" }, 'test(cart): add the total tests');
  write(ws.root, WS_REPORT, wsReport([`${commit}: test(cart): add the total tests`]));
  passes(setAcTests(ws));
  assert.match(read(ws.root, WS_SPEC), new RegExp(`\\nac_test_commits:\\n  - ${commit} [0-9a-f]{12}\\n`));
  write(ws.root, WS_REPORT, wsReport([]));
  passes(setBuilding(ws));
});

test('M-019.AC-07: set building --ac-tests refuses a client repo with uncommitted changes, names each changed file, and records nothing', () => {
  const ws = workspaceUnit({ building: true });
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  const commit = clientCommit(ws.client, { 'test/cart.test.js': "test('cart shows the total', () => {});\n" }, 'test: add the cart tests');
  write(ws.root, WS_REPORT, wsReport([`${commit}: test: add the cart tests`]));
  write(ws.client, 'src/app.ts', 'export const dirty = 1;\n');
  write(ws.client, 'notes.md', '# Notes\n');
  assert.deepEqual(namedFiles(refusal(setAcTests(ws))), ['workspace/notes.md', 'workspace/src/app.ts']);
  assert.doesNotMatch(read(ws.root, WS_SPEC), /ac_test_commits/);
  assert.equal(read(ws.client, 'src/app.ts'), 'export const dirty = 1;\n');
});

test('M-019.AC-07: set building --ac-tests from defined refuses a client repo with uncommitted changes, names each changed file, and leaves the unit defined', () => {
  const ws = workspaceUnit();
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  const commit = clientCommit(ws.client, { 'test/cart.test.js': "test('cart shows the total', () => {});\n" }, 'test: add the cart tests');
  write(ws.root, WS_REPORT, wsReport([`${commit}: test: add the cart tests`]));
  write(ws.client, 'notes.md', '# Notes\n');
  assert.deepEqual(namedFiles(refusal(setAcTests(ws))), ['workspace/notes.md']);
  assert.match(read(ws.root, WS_SPEC), /\nstatus: defined\n/);
  assert.doesNotMatch(read(ws.root, WS_SPEC), /ac_test_commits/);
});

test('M-019.AC-07: set building --ac-tests from defined refuses a client branch of the unit name with a commit that no record lists and that is no recorded AC-test commit, naming the branch, and records nothing', () => {
  const ws = workspaceUnit();
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  clientCommit(ws.client, { 'src/cart.ts': 'export {};\n' }, 'feat: someone else made this');
  namesBranch(refusal(setAcTests(ws)), WS_BRANCH);
  assert.match(read(ws.root, WS_SPEC), /\nstatus: defined\n/);
  assert.doesNotMatch(read(ws.root, WS_SPEC), /ac_test_commits/);
});

test('M-019.AC-07: set building of a quick refuses its client branch fix/<slug> with a commit that only a milestone record lists, naming it, and passes once its own Q-###.md lists the commit', () => {
  const ws = workspaceUnit();
  const quick = wsQuick(ws.root);
  sh(ws.client, 'switch', '-q', '-c', WS_QUICK_BRANCH);
  const commit = clientCommit(ws.client, { 'src/label.ts': "export const label = 'Cart';\n" }, 'fix: the cart label');
  sh(ws.client, 'switch', '-q', 'main');
  write(ws.root, WS_REPORT, wsReport([`${commit}: fix: the cart label`]));
  namesBranch(refusal(setBuilding(ws, 'Q-001')), WS_QUICK_BRANCH);
  assert.match(read(ws.root, WS_QUICK), /\nstatus: defined\n/);
  write(ws.root, WS_QUICK, wsQuickRecord(quick, [`${commit}: fix: the cart label`]));
  passes(setBuilding(ws, 'Q-001'));
});
