import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, project, read, tempDir, write } from './helpers.ts';

const CLI = join(ROOT, 'src/cli.ts');
const M = '.specstral/initiatives/I-001-shop/milestones/M-001-list';
const OPEN = '## Checklist\n\n- [x] AC-01: add saves a link\n- [ ] AC-02: list prints links\n- [ ] review\n';

interface Stop {
  status: number | null;
  stdout: string;
}

// Runs `specstral hook stop` with the raw stdin text, from a folder outside the project.
function hookRaw(stdin: string, cwd = tempDir()): Stop {
  const result = spawnSync(process.execPath, [CLI, 'hook', 'stop'], { cwd, input: stdin, encoding: 'utf8' });
  assert.equal(result.stderr, '');
  return { status: result.status, stdout: result.stdout };
}

function hook(root: string, active = false, session = 's1'): Stop {
  return hookRaw(JSON.stringify({ session_id: session, cwd: root, stop_hook_active: active, hook_event_name: 'Stop' }));
}

function blocks(stop: Stop, reason: RegExp): void {
  assert.equal(stop.status, 0);
  const output = JSON.parse(stop.stdout) as { decision: string; reason: string };
  assert.equal(output.decision, 'block');
  assert.match(output.reason, reason);
}

function allows(stop: Stop): void {
  assert.equal(stop.status, 0);
  assert.equal(stop.stdout, '');
}

function milestone(root: string, status: string, report?: string): void {
  write(root, `${M}/spec.md`, `---\nid: M-001\ntitle: list\ntype: feature\nrigor: lean\nuat: yes\nstatus: ${status}\n---\n`);
  const path = join(root, M, 'report.md');
  if (report === undefined) rmSync(path, { force: true });
  else write(root, `${M}/report.md`, `---\nid: M-001\n---\n\n${report}`);
}

function building(report = OPEN): string {
  const root = project();
  write(root, '.specstral/initiatives/I-001-shop/plan.md', '---\nid: I-001\ntitle: shop\nstatus: active\n---\n');
  milestone(root, 'building', report);
  return root;
}

test('open checklist items and no blocker: blocks with a short reason', () => {
  blocks(hook(building()), /^M-001: 2 open checklist items, no blocker\. Continue, or write the blocker before you ask the user\. When this session does not build M-001, end the turn\.$/);
  blocks(hook(building(`${OPEN}\n## Blockers\n\n<!-- Open blockers only. -->\n`)), /^M-001: 2 open/);
});

test('a stated blocker allows the stop: a gate-3 question, a finding, or an agent without its return shape', () => {
  allows(hook(building(`${OPEN}\n## Blockers\n\n- Gate 3: AC-02 says exit 1, the test expects 2. Which one is right?\n`)));
  allows(hook(building(`${OPEN}\n## Blockers\n\n- F-02: the fix changes the data format\n`)));
  allows(hook(building(`${OPEN}\n## Blockers\n\n- Agent: checker (verify): no result in its return shape\n`)));
});

test('a line that is not a blocker does not allow the stop', () => {
  blocks(hook(building(`${OPEN}\n## Blockers\n\n- none\n`)), /^M-001: 2 open/);
});

test('3 blocks in a row, then the 4th stop is allowed', () => {
  const root = building();
  blocks(hook(root, false), /M-001/);
  blocks(hook(root, true), /M-001/);
  blocks(hook(root, true), /M-001/);
  allows(hook(root, true));
  allows(hook(root, true));
});

test('a user prompt resets the count: stop_hook_active false blocks again', () => {
  const root = building();
  for (const active of [false, true, true]) blocks(hook(root, active), /M-001/);
  allows(hook(root, true));
  blocks(hook(root, false), /M-001/);
});

test('another session counts from 0, and the counter lives in .specstral/.local/', () => {
  const root = building();
  for (const active of [false, true, true]) blocks(hook(root, active, 's1'), /M-001/);
  blocks(hook(root, true, 's2'), /M-001/);
  assert.deepEqual(JSON.parse(read(root, '.specstral/.local/stop-hook.json')), { session: 's2', count: 1 });
});

test('a unit that is not building allows the stop', () => {
  const root = building();
  for (const status of ['planned', 'defined', 'done']) {
    milestone(root, status, OPEN);
    allows(hook(root));
  }
  assert.equal(existsSync(join(root, '.specstral/.local')), false);
});

test('a closed checklist allows the stop: the uat: yes end of build', () => {
  allows(hook(building('## Checklist\n\n- [x] AC-01: add saves a link\n- [x] review\n- [x] verify\n')));
});

test('no report.md or no checklist allows the stop', () => {
  const root = building();
  milestone(root, 'building');
  allows(hook(root));
  milestone(root, 'building', '## AC tests\n\n- 1a2b3c4: npm test → 2 failing\n');
  allows(hook(root));
});

test('a building quick with open items blocks', () => {
  const root = project();
  write(root, '.specstral/quick/Q-002-footer.md', `---\nid: Q-002\ntitle: footer\ntype: feature\nrigor: lean\nstatus: building\n---\n\n${OPEN}`);
  blocks(hook(root), /^Q-002: 2 open checklist items/);
});

test('bad input fails open: bad JSON, empty stdin, wrong fields, no .specstral/', () => {
  const root = building();
  allows(hookRaw('{not json', root));
  allows(hookRaw('', root));
  allows(hookRaw('null', root));
  allows(hookRaw(JSON.stringify({ session_id: 's1', cwd: root }), root));
  allows(hookRaw(JSON.stringify({ session_id: 1, cwd: root, stop_hook_active: false }), root));
  allows(hook(tempDir()));
  allows(hook(project()));
});

test('the cwd from the input wins over the process cwd', () => {
  const root = building();
  blocks(hookRaw(JSON.stringify({ session_id: 's1', stop_hook_active: false }), root), /M-001/);
  allows(hookRaw(JSON.stringify({ session_id: 's1', cwd: tempDir(), stop_hook_active: false }), root));
});

test('hook takes only a known name, and a wrong name exits 1, so it never blocks a stop', () => {
  for (const args of [['hook', 'start'], ['hook'], ['hook', 'stop', 'extra']]) {
    const result = spawnSync(process.execPath, [CLI, ...args], { input: '', encoding: 'utf8' });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /^hook: hook takes one name: stop, pre-tool-use, guard, guard-client, pre-compact, session-start\. Next: /);
  }
});

function withTasks(root: string, tasks: unknown, active = false): Stop {
  return hookRaw(JSON.stringify({ session_id: 's1', cwd: root, stop_hook_active: active, hook_event_name: 'Stop', background_tasks: tasks }));
}

const agent = (status: string) => ({ id: 'a1', type: 'subagent', status, description: 'review M-001', agent_type: 'specstral:reviewer' });

// Today's block reason of the open checklist of M-001, word for word.
const REASON = 'M-001: 2 open checklist items, no blocker. Continue, or write the blocker before you ask the user. When this session does not build M-001, end the turn.';

function blocksWithReason(stop: Stop): void {
  assert.equal(stop.status, 0);
  assert.deepEqual(JSON.parse(stop.stdout), { decision: 'block', reason: REASON });
}

const COUNTER = '.specstral/.local/stop-hook.json';

test('any listed background task allows the stop and writes no counter, whatever its type or status (M-012.AC-01, M-012.AC-02)', () => {
  const lists: unknown[] = [
    [{ id: 'b1', type: 'shell', status: 'running', description: 'npm test' }],
    [{ id: 'm1', type: 'monitor', status: 'running', description: 'watch the eval log' }],
    [agent('pending')],
    [{ id: 'w1', type: 'workflow', status: 'running', description: 'deploy preview' }],
    [{ id: 'x1' }],
    [null, { id: 'b2', type: 'shell', status: 'running' }],
    [agent('completed')],
    [agent('completed'), agent('failed')],
    [{ id: 'b1', type: 'shell', status: 'running' }, agent('running')],
  ];
  for (const tasks of lists) {
    const root = building();
    allows(withTasks(root, tasks));
    assert.equal(existsSync(join(root, COUNTER)), false, `no counter write for ${JSON.stringify(tasks)}`);
  }
});

test('a listed shell task allows the stop also with stop_hook_active true (M-012.AC-01)', () => {
  const root = building();
  allows(withTasks(root, [{ id: 'b1', type: 'shell', status: 'running' }], true));
  assert.equal(existsSync(join(root, COUNTER)), false);
});

test('a stop allowed for a listed task keeps the count: 2 more blocks, then the stop is allowed (M-012.AC-02)', () => {
  const root = building();
  blocksWithReason(hook(root, false));
  assert.equal(read(root, COUNTER), '{"session":"s1","count":1}\n');
  allows(withTasks(root, [{ id: 'b1', type: 'shell', status: 'running' }], true));
  assert.equal(read(root, COUNTER), '{"session":"s1","count":1}\n', 'the allowed stop leaves the count');
  blocksWithReason(hook(root, true));
  assert.equal(read(root, COUNTER), '{"session":"s1","count":2}\n');
  blocksWithReason(hook(root, true));
  assert.equal(read(root, COUNTER), '{"session":"s1","count":3}\n');
  allows(hook(root, true));
});

test('a missing, empty, non-list, or no-object background_tasks keeps the checklist rule (M-012.AC-03)', () => {
  const root = building();
  blocksWithReason(hook(root));
  for (const tasks of [[], 'subagent', { type: 'subagent', status: 'running' }, [null, 7, 'running']]) {
    rmSync(join(root, '.specstral/.local'), { recursive: true, force: true });
    blocksWithReason(withTasks(root, tasks));
  }
});
