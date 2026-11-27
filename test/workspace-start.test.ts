import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WS_BRANCH, WS_REPORT, WS_SPEC, clientCommit, read, runClient, sh, workspaceUnit, write, wsReport, type RunResult, type WorkspaceUnit } from './helpers.ts';

// M-019 D-09, D-10: `set <ID> building` starts every build and quick, also a resume, so it is the gate
// before the first client write: it refuses a client repo with uncommitted changes, naming each
// changed file, and a client branch of the unit's name that the unit record lists no commit of,
// naming the branch; it never stashes, resets, or switches, so the client repo stays as it was.

function setBuilding(ws: WorkspaceUnit): RunResult {
  return runClient(['set', 'M-001', 'building'], ws.root, ws.client);
}

function refusal(result: RunResult): string {
  assert.equal(result.status, 1, `expected a refusal: ${result.stdout}`);
  assert.match(result.stderr, /^\S+: [\s\S]* Next: /);
  return result.stderr;
}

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

test('M-019.AC-07: set building passes a clean client repo on another branch, refuses an existing client branch of the unit name that the unit record lists no commit of, naming it, and passes once the record lists a commit', () => {
  const ws = workspaceUnit();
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
