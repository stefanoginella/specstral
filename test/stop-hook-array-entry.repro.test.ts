import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { ROOT, project, write, tempDir } from './helpers.ts';

const CLI = join(ROOT, 'src/cli.ts');
const M = '.specstral/initiatives/I-001-shop/milestones/M-001-list';
const OPEN = '## Checklist\n\n- [x] AC-01: add saves a link\n- [ ] AC-02: list prints links\n- [ ] review\n';
const REASON = 'M-001: 2 open checklist items, no blocker. Continue, or write the blocker before you ask the user. When this session does not build M-001, end the turn.';

function building(): string {
  const root = project();
  write(root, '.specstral/initiatives/I-001-shop/plan.md', '---\nid: I-001\ntitle: shop\nstatus: active\n---\n');
  write(root, `${M}/spec.md`, '---\nid: M-001\ntitle: list\ntype: feature\nrigor: lean\nuat: yes\nstatus: building\n---\n');
  write(root, `${M}/report.md`, `---\nid: M-001\n---\n\n${OPEN}`);
  return root;
}

for (const tasks of [[[]], [[1, 2]]]) {
  test(`background_tasks ${JSON.stringify(tasks)} has no object entry: blocks with today's reason (M-012.AC-03)`, () => {
    const root = building();
    const input = JSON.stringify({ session_id: 's1', cwd: root, stop_hook_active: false, hook_event_name: 'Stop', background_tasks: tasks });
    const result = spawnSync(process.execPath, [CLI, 'hook', 'stop'], { cwd: tempDir(), input, encoding: 'utf8' });
    assert.equal(result.status, 0);
    assert.notEqual(result.stdout, '', 'the hook allowed the stop');
    assert.deepEqual(JSON.parse(result.stdout), { decision: 'block', reason: REASON });
  });
}
