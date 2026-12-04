import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readdirSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, project, tempDir, write } from './helpers.ts';

// Q-092 F-24: the Stop hook writes its counter only in the project's own .specstral/.local/ folder;
// when .specstral itself is a symlink, it writes nothing and allows the stop
// (.specstral/architecture/cli.md ## Hooks).

const CLI = join(ROOT, 'src/cli.ts');
const M = 'initiatives/I-001-shop/milestones/M-001-list';

test('Q-092.AC-03: a .specstral folder that is a symlink to a folder outside the project: the hook allows the stop and the outside folder gains no .local', () => {
  const root = project('');
  const outside = tempDir();
  write(outside, 'config.yaml', 'default_branch: main\ndefault_rigor: lean\n');
  write(outside, 'initiatives/I-001-shop/plan.md', '---\nid: I-001\ntitle: shop\nstatus: active\n---\n');
  write(outside, `${M}/spec.md`, '---\nid: M-001\ntitle: list\ntype: feature\nrigor: lean\nuat: yes\nstatus: building\n---\n');
  write(outside, `${M}/report.md`, '---\nid: M-001\n---\n\n## Checklist\n\n- [x] AC-01: add saves a link\n- [ ] AC-02: list prints links\n- [ ] review\n');
  symlinkSync(outside, join(root, '.specstral'), 'dir');
  const input = JSON.stringify({ session_id: 's1', cwd: root, stop_hook_active: false, hook_event_name: 'Stop' });
  const stop = spawnSync(process.execPath, [CLI, 'hook', 'stop'], { cwd: tempDir(), input, encoding: 'utf8' });
  assert.equal(stop.status, 0, stop.stderr);
  assert.equal(stop.stdout, '', 'the hook blocked the stop');
  assert.deepEqual(readdirSync(outside).sort(), ['config.yaml', 'initiatives']);
});
