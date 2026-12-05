import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, project, tempDir, write } from './helpers.ts';

// Q-021 D-03: the Stop hook writes its counter only to a regular file in the project's own
// .specstral/.local/ folder; a symlinked counter file or .local folder makes it write nothing and
// allow the stop.

const CLI = join(ROOT, 'src/cli.ts');
const M = '.specstral/initiatives/I-001-shop/milestones/M-001-list';

// A project with a building feature milestone that has open checklist items and no blocker, so
// the hook would block the stop.
function building(): string {
  const root = project();
  write(root, '.specstral/initiatives/I-001-shop/plan.md', '---\nid: I-001\ntitle: shop\nstatus: active\n---\n');
  write(root, `${M}/spec.md`, '---\nid: M-001\ntitle: list\ntype: feature\nrigor: lean\nuat: yes\nstatus: building\n---\n');
  write(root, `${M}/report.md`, '---\nid: M-001\n---\n\n## Checklist\n\n- [x] AC-01: add saves a link\n- [ ] AC-02: list prints links\n- [ ] review\n');
  return root;
}

// Runs `specstral hook stop` for the project, from a folder outside it, with stop_hook_active false.
function hook(root: string): { status: number | null; stdout: string; stderr: string } {
  const input = JSON.stringify({ session_id: 's1', cwd: root, stop_hook_active: false, hook_event_name: 'Stop' });
  const result = spawnSync(process.execPath, [CLI, 'hook', 'stop'], { cwd: tempDir(), input, encoding: 'utf8' });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

function allows(root: string): void {
  const stop = hook(root);
  assert.equal(stop.status, 0, stop.stderr);
  assert.equal(stop.stdout, '', 'the hook blocked the stop');
}

test('Q-021.AC-03: a counter file that is a symlink to a file outside the project: the hook allows the stop and the outside file is unchanged', () => {
  const root = building();
  const outside = tempDir();
  write(outside, 'victim.json', '{"keep":"these bytes"}\n');
  mkdirSync(join(root, '.specstral/.local'), { recursive: true });
  symlinkSync(join(outside, 'victim.json'), join(root, '.specstral/.local/stop-hook.json'));
  allows(root);
  assert.equal(readFileSync(join(outside, 'victim.json'), 'utf8'), '{"keep":"these bytes"}\n');
  assert.deepEqual(readdirSync(outside), ['victim.json']);
});

test('Q-021.AC-03: a counter file that is a dangling symlink to a path outside the project: the hook allows the stop and creates no file there', () => {
  const root = building();
  const outside = tempDir();
  mkdirSync(join(root, '.specstral/.local'), { recursive: true });
  symlinkSync(join(outside, 'planted.json'), join(root, '.specstral/.local/stop-hook.json'));
  allows(root);
  assert.equal(existsSync(join(outside, 'planted.json')), false);
  assert.deepEqual(readdirSync(outside), []);
});

test('Q-021.AC-03: a .specstral/.local folder that is a symlink to a folder outside the project: the hook allows the stop and the outside folder stays unchanged', () => {
  const root = building();
  const outside = tempDir();
  write(outside, 'notes.txt', 'keep\n');
  symlinkSync(outside, join(root, '.specstral/.local'), 'dir');
  allows(root);
  assert.deepEqual(readdirSync(outside), ['notes.txt']);
  assert.equal(readFileSync(join(outside, 'notes.txt'), 'utf8'), 'keep\n');
});
