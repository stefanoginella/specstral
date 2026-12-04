import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { ROOT, WS_BRANCH, WS_REPORT, WS_SPEC, clientCommit, clientState, commitAll, onlyLeftovers, read, runClient, sh, workspaceUnit, write, wsReport, type RunResult, type WorkspaceUnit } from './helpers.ts';

// M-019 D-06: in workspace mode the AC tests live in the client repo with no Specstral ID.
// `set <ID> building --ac-tests` records the client HEAD, the tamper check and the edit hook read the
// client history, and `## AC tests` of the unit record maps each AC to its client file and test name.

const CART_TESTS = "import { test } from 'node:test';\n\ntest('cart shows the total', () => {});\ntest('cart shows zero when empty', () => {});\n";
const TESTS = { 'test/cart.test.js': CART_TESTS };
const MAP = ['M-001.AC-01: workspace/test/cart.test.js: cart shows the total', 'M-001.AC-02: workspace/test/cart.test.js: cart shows zero when empty'];

interface AcTests extends WorkspaceUnit {
  commit: string;
  set: RunResult;
}

// M-001 building with its client AC-test commit on feat/shop, listed in ## Client commits, and its
// ## AC tests map lines (before = a step after them).
function acTestCommit(files: Record<string, string>, map: string[], before: (ws: WorkspaceUnit) => void): WorkspaceUnit & { commit: string } {
  const ws = workspaceUnit({ building: true });
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  const commit = clientCommit(ws.client, files, 'test: add the cart tests');
  write(ws.root, WS_REPORT, wsReport([`${commit}: test: add the cart tests`], [`${commit}: npm test → 2 failing: src/cart.js does not exist yet`, ...map]));
  before(ws);
  return { ...ws, commit };
}

// The AC-test commit recorded with `set M-001 building --ac-tests` (before = a step before the set).
function acTests(files: Record<string, string> = TESTS, map: string[] = MAP, before = (_ws: WorkspaceUnit) => {}): AcTests {
  const t = acTestCommit(files, map, before);
  const set = runClient(['set', 'M-001', 'building', '--ac-tests'], t.root, t.client);
  commitAll(t.root, 'docs: record the AC-test commit');
  return { ...t, set };
}

// A client commit that set --ac-tests refuses (Q-092 D-01), its ac_test_commits item written into the
// spec directly, for the tamper check of a bad recorded commit.
function writtenAcTests(files: Record<string, string>, before = (_ws: WorkspaceUnit) => {}): WorkspaceUnit & { commit: string } {
  const t = acTestCommit(files, MAP, before);
  write(t.root, WS_SPEC, read(t.root, WS_SPEC).replace(/\nspec_hash: ([0-9a-f]{64})\n/, (line, hash: string) => `${line}ac_test_commits:\n  - ${t.commit} ${hash.slice(0, 12)}\n`));
  assert.match(read(t.root, WS_SPEC), /\nac_test_commits:\n/);
  commitAll(t.root, 'docs: record the AC-test commit');
  return t;
}

function recorded(t: AcTests): void {
  assert.equal(t.set.status, 0, t.set.stderr);
}

function check(t: WorkspaceUnit): RunResult {
  return runClient(['check', 'M-001'], t.root, t.client);
}

const lines = (result: RunResult, rule: string) => result.stdout.split('\n').filter((l) => new RegExp(`^error \\S+ ${rule}: `).test(l));

test('M-019.AC-03: set --ac-tests records the client HEAD commit with the hash prefix, not the root HEAD, in workspace mode', () => {
  const t = acTests();
  recorded(t);
  const hash12 = /spec_hash: (\w{12})/.exec(read(t.root, WS_SPEC))?.[1] ?? '';
  assert.equal(t.set.stdout.trim(), `M-001: building → building (AC-test commit ${t.commit.slice(0, 12)})`);
  assert.match(read(t.root, WS_SPEC), new RegExp(`\\nac_test_commits:\\n  - ${t.commit} ${hash12}\\n`));
  const rootCommits = sh(t.root, 'rev-list', '--all').trim().split('\n');
  for (const commit of rootCommits) assert.ok(!read(t.root, WS_SPEC).includes(commit), `a root commit is recorded: ${commit}`);
});

test('M-019.AC-03: set --ac-tests refuses when the client HEAD is not on the unit client branch, and records nothing', () => {
  const t = acTests(TESTS, MAP, (ws) => sh(ws.client, 'switch', '-q', 'main'));
  assert.equal(t.set.status, 1, `expected a refusal: ${t.set.stdout}`);
  assert.match(t.set.stderr, /^\S+: .* Next: /);
  assert.doesNotMatch(read(t.root, WS_SPEC), /ac_test_commits/);
});

test('M-019.AC-03: check reports no tamper error while the client AC tests are as the AC-test commit left them, and one that names the client test file after a later client commit changes it', () => {
  const t = acTests();
  recorded(t);
  clientCommit(t.client, { 'src/cart.js': 'export const total = () => 0;\n' }, 'feat: add the cart');
  assert.deepEqual(lines(check(t), 'tamper'), [], 'a later commit of client code is no tamper');
  clientCommit(t.client, { 'test/cart.test.js': "import { test } from 'node:test';\n\ntest('cart shows the total', () => {});\n" }, 'test: drop a test');
  const result = check(t);
  assert.equal(result.status, 1, result.stdout);
  const tamper = lines(result, 'tamper');
  assert.equal(tamper.length, 1, result.stdout);
  assert.ok(tamper[0]?.includes('workspace/test/cart.test.js'), tamper[0]);
});

test('M-019.AC-03: check reports a tamper error that names the client test file for an uncommitted edit of it', () => {
  const t = acTests();
  recorded(t);
  write(t.client, 'test/cart.test.js', `${CART_TESTS}// weaker\n`);
  const result = check(t);
  assert.equal(result.status, 1, result.stdout);
  const tamper = lines(result, 'tamper');
  assert.equal(tamper.length, 1, result.stdout);
  assert.ok(tamper[0]?.includes('workspace/test/cart.test.js'), tamper[0]);
});

test('M-019.AC-03: check reports a tamper error for a recorded client commit that is not in the history of the client HEAD', () => {
  const t = acTests();
  recorded(t);
  sh(t.client, 'switch', '-q', '-C', WS_BRANCH, 'main');
  clientCommit(t.client, TESTS, 'test: add the cart tests again');
  const result = check(t);
  assert.equal(result.status, 1, result.stdout);
  assert.ok(lines(result, 'tamper').some((l) => l.includes(t.commit.slice(0, 12))), result.stdout);
});

test('M-019.AC-03: check reports a tamper error for a recorded client commit that touches a client file outside the test paths', () => {
  const t = writtenAcTests({ ...TESTS, 'src/cart.js': 'export {};\n' });
  const result = check(t);
  assert.equal(result.status, 1, result.stdout);
  assert.ok(lines(result, 'tamper').some((l) => l.includes(t.commit.slice(0, 12)) && /(?:workspace\/)?src\/cart\.js/.test(l)), result.stdout);
});

// The PreToolUse hook (test/pre-tool-use-hook.test.ts), from a folder outside the project.
function edit(cwd: string, file: string): { status: number | null; stdout: string } {
  const input = JSON.stringify({ session_id: 's1', cwd, hook_event_name: 'PreToolUse', tool_name: 'Edit', tool_input: { file_path: file, old_string: 'a', new_string: 'b' } });
  const result = spawnSync(process.execPath, [join(ROOT, 'src/cli.ts'), 'hook', 'pre-tool-use'], { cwd: ROOT, input, encoding: 'utf8' });
  assert.equal(result.stderr, '');
  return { status: result.status, stdout: result.stdout };
}

function denied(hook: { status: number | null; stdout: string }): string {
  assert.equal(hook.status, 0);
  assert.notEqual(hook.stdout, '', 'the edit was allowed');
  const output = JSON.parse(hook.stdout) as { hookSpecificOutput: { permissionDecision: string; permissionDecisionReason: string } };
  assert.equal(output.hookSpecificOutput.permissionDecision, 'deny');
  return output.hookSpecificOutput.permissionDecisionReason;
}

test('M-019.AC-03: the edit hook denies an edit of a client AC test file, by its absolute path or from the client folder, and allows another client test file and client code', () => {
  const t = acTests();
  recorded(t);
  const before = clientState(t.client);
  const reason = denied(edit(t.root, join(t.client, 'test/cart.test.js')));
  assert.match(reason, /^workspace\/test\/cart\.test\.js is an AC test of M-001, locked by its AC-test commit\. /);
  assert.match(denied(edit(t.client, 'test/cart.test.js')), /^workspace\/test\/cart\.test\.js is an AC test of M-001/);
  for (const file of ['test/other.test.js', 'src/cart.js']) assert.deepEqual(edit(t.root, join(t.client, file)), { status: 0, stdout: '' }, file);
  assert.deepEqual(clientState(t.client), before, 'the client repo changed: the edit hook');
});

test('M-019.AC-03: only the test path globs under the workspace path match client files: a client file that a root glob would match is outside the client test paths, a tamper error for its AC-test commit, and no AC test file for the edit hook', () => {
  const t = writtenAcTests({ ...TESTS, 'src/cart.spec.js': "test('cart spec', () => {});\n" }, (ws) => write(ws.root, '.specstral/testing.md', '# Testing\n\n## Test paths\n\n- `src/**/*.spec.js`\n- `workspace/test/**/*.test.js`\n'));
  const result = check(t);
  assert.equal(result.status, 1, result.stdout);
  assert.ok(lines(result, 'tamper').some((l) => l.includes(t.commit.slice(0, 12)) && /workspace\/src\/cart\.spec\.js/.test(l)), result.stdout);
  assert.deepEqual(edit(t.root, join(t.client, 'src/cart.spec.js')), { status: 0, stdout: '' }, 'the edit hook denies a client file outside the client test paths');
  assert.match(denied(edit(t.root, join(t.client, 'test/cart.test.js'))), /^workspace\/test\/cart\.test\.js is an AC test of M-001/);
});

test('M-019.AC-04: check reports a traceability error that names the AC with no map line in ## AC tests, and none for the mapped AC', () => {
  const t = acTests(TESTS, [MAP[0]!]);
  recorded(t);
  const result = check(t);
  const trace = lines(result, 'traceability');
  assert.equal(trace.length, 1, result.stdout);
  assert.match(trace[0] ?? '', /M-001\.AC-02/);
  assert.equal(result.status, 1);
});

test('M-019.AC-04: check reports a traceability error that names the AC whose mapped client file is missing', () => {
  const t = acTests(TESTS, [MAP[0]!, 'M-001.AC-02: workspace/test/gone.test.js: cart shows zero when empty']);
  recorded(t);
  const trace = lines(check(t), 'traceability');
  assert.equal(trace.length, 1, trace.join('\n'));
  assert.match(trace[0] ?? '', /M-001\.AC-02/);
});

test('M-019.AC-04: check reports a traceability error that names each AC whose map line names its client file without the workspace prefix, or under another folder', () => {
  // elsewhere/ is as long as workspace/, so its client path would name the real client file.
  const t = acTests(TESTS, ['M-001.AC-01: test/cart.test.js: cart shows the total', 'M-001.AC-02: elsewhere/test/cart.test.js: cart shows zero when empty']);
  recorded(t);
  const trace = lines(check(t), 'traceability');
  assert.equal(trace.length, 2, trace.join('\n'));
  assert.match(trace.join('\n'), /M-001\.AC-01/);
  assert.match(trace.join('\n'), /M-001\.AC-02/);
});

test('M-019.AC-04: check reports a traceability error that names the AC whose mapped client file does not hold the mapped test name', () => {
  const t = acTests(TESTS, [MAP[0]!, 'M-001.AC-02: workspace/test/cart.test.js: cart shows the subtotal']);
  recorded(t);
  const trace = lines(check(t), 'traceability');
  assert.equal(trace.length, 1, trace.join('\n'));
  assert.match(trace[0] ?? '', /M-001\.AC-02/);
});

test('M-019.AC-04: check reports no error when each AC maps to a client file that holds its test name', () => {
  const t = acTests();
  recorded(t);
  const result = check(t);
  onlyLeftovers(result.stdout);
  assert.equal(result.status, 0);
});

test('M-019.AC-04: a test name with a colon in it is found in the mapped client file', () => {
  const files = { 'test/cart.test.js': "import { test } from 'node:test';\n\ntest('total: the sum of the items', () => {});\ntest('empty: zero', () => {});\n" };
  const t = acTests(files, ['M-001.AC-01: workspace/test/cart.test.js: total: the sum of the items', 'M-001.AC-02: workspace/test/cart.test.js: empty: zero']);
  recorded(t);
  const result = check(t);
  onlyLeftovers(result.stdout);
});

test('M-019.AC-04: a superseded AC of a done unit needs no map line', () => {
  const t = acTests(TESTS, [MAP[0]!]);
  recorded(t);
  write(t.root, WS_SPEC, read(t.root, WS_SPEC).replace('status: building', 'status: done'));
  write(t.root, '.specstral/quick/Q-002-empty.md', '---\nid: Q-002\ntitle: empty\ntype: feature\nrigor: lean\nstatus: planned\n---\n\n## Spec\n\nShow an empty cart.\n\n### Acceptance criteria\n\n- AC-01: The cart shows "empty", when it is empty (supersedes M-001.AC-02).\n');
  commitAll(t.root, 'docs: plan the empty cart');
  const result = check(t);
  assert.deepEqual(lines(result, 'traceability'), [], result.stdout);
  assert.equal(result.status, 0, result.stdout);
});
