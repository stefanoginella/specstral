import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { ROOT, clientRepo, commitAll, ignore, project, run, tempDir, workspaceKey, write } from './helpers.ts';

// M-014 F-12: a verb run inside the client folder finds the root above it, the repo whose
// config.yaml names that folder as its workspace, never the client repo as a project
// (.specstral/architecture/workspace.md ## CLI).

const CLI = join(ROOT, 'src/cli.ts');
const M = '.specstral/initiatives/I-001-shop/milestones/M-001-cart';

function workspaceProject(): { root: string; client: string } {
  const root = project();
  workspaceKey(root, 'workspace/');
  ignore(root, '/workspace/');
  const client = join(root, 'workspace');
  clientRepo(client);
  return { root, client };
}

function hook(name: string, input: object): string {
  const result = spawnSync(process.execPath, [CLI, 'hook', name], { cwd: tempDir(), input: JSON.stringify(input), encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

test('status run inside the client folder shows the root, with the workspace line', () => {
  const { root, client } = workspaceProject();
  const result = run(['status'], client);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, run(['status'], root).stdout);
  // The root has no AGENTS.md block, so the Setup line of M-035.AC-08 follows.
  assert.equal(result.stdout, 'specstral dev\nWorkspace workspace/: branch main, clean\nSetup: the AGENTS.md block is out of date → /specstral:setup\nNext: /specstral:plan, or /specstral:quick for a small change to released work\n');
});

test('check run inside the client folder checks the root', () => {
  const { root, client } = workspaceProject();
  const result = run(['check'], client);
  assert.equal(result.stdout, run(['check'], root).stdout);
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test('quote run inside the client folder reads paths from the root', () => {
  const { client } = workspaceProject();
  const result = run(['quote'], client, {}, 'workspace/src/app.ts:1 export const total\n');
  assert.equal(result.stdout, 'quote: 1 found, 0 not found\n', result.stderr);
  assert.equal(result.status, 0);
});

// The AC-test commit is recorded before the workspace key is set: in workspace mode, --ac-tests
// records the client HEAD, and a root record keeps the root rules (M-019 D-16).
test('the pre-tool-use hook run inside the client folder locks an AC test of the root', () => {
  const root = project();
  write(root, '.specstral/testing.md', '# Testing\n\n## Test paths\n\n- `test/**/*.test.ts`\n');
  write(root, '.specstral/initiatives/I-001-shop/plan.md', '---\nid: I-001\ntitle: shop\nstatus: active\n---\n');
  write(root, `${M}/spec.md`, '---\nid: M-001\ntitle: cart\ntype: feature\nrigor: lean\nuat: no\nstatus: planned\n---\n\n## Acceptance criteria\n\n- AC-01: The cart shows the total, when an item is added.\n');
  for (const args of [['set', 'M-001', 'defined', '--approve'], ['set', 'M-001', 'building']]) assert.equal(run(args, root).status, 0);
  commitAll(root, 'docs: define the cart');
  write(root, 'test/cart.test.ts', '// M-001.AC-01\n');
  commitAll(root, 'test: add the cart AC tests');
  assert.equal(run(['set', 'M-001', 'building', '--ac-tests'], root).status, 0);
  commitAll(root, 'docs: record the AC-test commit');
  workspaceKey(root, 'workspace/');
  ignore(root, '/workspace/');
  const client = join(root, 'workspace');
  clientRepo(client);
  const input = { session_id: 's1', cwd: client, hook_event_name: 'PreToolUse', tool_name: 'Edit', tool_input: { file_path: join(root, 'test/cart.test.ts'), old_string: 'a', new_string: 'b' } };
  const out = hook('pre-tool-use', input);
  assert.notEqual(out, '', 'the hook let the AC-test edit through');
  assert.equal((JSON.parse(out) as { hookSpecificOutput: { permissionDecision: string } }).hookSpecificOutput.permissionDecision, 'deny');
});

test('the stop hook run inside the client folder sees the open work of the root', () => {
  const { root, client } = workspaceProject();
  write(root, '.specstral/initiatives/I-001-shop/plan.md', '---\nid: I-001\ntitle: shop\nstatus: active\n---\n');
  write(root, `${M}/spec.md`, '---\nid: M-001\ntitle: cart\ntype: feature\nrigor: lean\nuat: yes\nstatus: building\n---\n');
  write(root, `${M}/report.md`, '---\nid: M-001\n---\n\n## Checklist\n\n- [ ] AC-01: the cart shows the total\n');
  const out = hook('stop', { session_id: 's1', cwd: client, stop_hook_active: false, hook_event_name: 'Stop' });
  assert.notEqual(out, '', 'the hook allowed the stop');
  assert.equal((JSON.parse(out) as { decision: string }).decision, 'block');
});

test('a repo in another folder of the root, not the workspace, stays its own project', () => {
  const { root } = workspaceProject();
  const other = join(root, 'other');
  clientRepo(other);
  assert.equal(run(['status'], other).stdout, 'specstral dev\nNext: /specstral:setup\n');
});
