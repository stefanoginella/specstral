import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, commitAll, project, read, run, tempDir, write } from './helpers.ts';

const CLI = join(ROOT, 'src/cli.ts');
const SPEC = '.specstral/initiatives/I-001-shop/milestones/M-001-cart/spec.md';
const AC_TEST = 'test/cart.test.ts';

interface Hook {
  status: number | null;
  stdout: string;
}

// Runs `specstral hook pre-tool-use` with the raw stdin text, from a folder outside the project.
function hookRaw(stdin: string, cwd = tempDir()): Hook {
  const result = spawnSync(process.execPath, [CLI, 'hook', 'pre-tool-use'], { cwd, input: stdin, encoding: 'utf8' });
  assert.equal(result.stderr, '');
  return { status: result.status, stdout: result.stdout };
}

function edit(cwd: string, file: string, tool = 'Edit'): Hook {
  const input = tool === 'NotebookEdit' ? { notebook_path: file, new_source: 'x' } : { file_path: file, old_string: 'a', new_string: 'b' };
  return hookRaw(JSON.stringify({ session_id: 's1', cwd, hook_event_name: 'PreToolUse', permission_mode: 'bypassPermissions', tool_name: tool, tool_input: input }));
}

function denies(hook: Hook, reason: RegExp): void {
  assert.equal(hook.status, 0);
  const output = JSON.parse(hook.stdout) as { hookSpecificOutput: { hookEventName: string; permissionDecision: string; permissionDecisionReason: string } };
  assert.equal(output.hookSpecificOutput.hookEventName, 'PreToolUse');
  assert.equal(output.hookSpecificOutput.permissionDecision, 'deny');
  assert.match(output.hookSpecificOutput.permissionDecisionReason, reason);
}

function allows(hook: Hook): void {
  assert.equal(hook.status, 0);
  assert.equal(hook.stdout, '');
}

function cli(root: string, ...args: string[]): void {
  const result = run(args, root);
  assert.equal(result.status, 0, result.stderr);
}

// M-001 building, with its AC-test commit recorded under the current approval.
function locked(): string {
  const root = project();
  write(root, '.specstral/testing.md', '# Testing\n\n## Test paths\n\n- `test/**/*.test.ts`\n');
  write(root, '.specstral/initiatives/I-001-shop/plan.md', '---\nid: I-001\ntitle: shop\nstatus: active\n---\n');
  write(root, SPEC, '---\nid: M-001\ntitle: cart\ntype: feature\nrigor: lean\nuat: no\nstatus: planned\n---\n\n## Acceptance criteria\n\n- AC-01: The cart shows the total, when an item is added.\n');
  cli(root, 'set', 'M-001', 'defined', '--approve');
  cli(root, 'set', 'M-001', 'building');
  commitAll(root, 'docs: define the cart');
  write(root, AC_TEST, '// M-001.AC-01\n');
  commitAll(root, 'test: add the cart AC tests');
  cli(root, 'set', 'M-001', 'building', '--ac-tests');
  commitAll(root, 'docs: record the AC-test commit');
  return root;
}

test('an edit of an AC test file is denied, with a reason that names the file and the gate-3 blocker', () => {
  const root = locked();
  denies(edit(root, join(root, AC_TEST)), /^test\/cart\.test\.ts is an AC test of M-001, locked by its AC-test commit\. .*Write "- Gate 3: <the AC-test fix and why>" in ## Blockers of \.specstral\/initiatives\/I-001-shop\/milestones\/M-001-cart\/report\.md, then ask the user\.$/);
  for (const tool of ['Write', 'MultiEdit', 'NotebookEdit']) denies(edit(root, join(root, AC_TEST), tool), /AC test of M-001/);
  denies(edit(join(root, 'test'), 'cart.test.ts'), /AC test of M-001/);
});

test('an edit of any other file is allowed: code, a new test file, a file outside the project', () => {
  const root = locked();
  allows(edit(root, join(root, 'src/cart.ts')));
  allows(edit(root, join(root, 'test/unit.test.ts')));
  allows(edit(root, join(tempDir(), AC_TEST)));
  allows(edit(root, join(root, AC_TEST), 'Read'));
});

test('a symlinked path resolves to the AC test file', () => {
  const root = locked();
  const link = join(tempDir(), 'project');
  symlinkSync(root, link);
  denies(edit(link, join(link, AC_TEST)), /^test\/cart\.test\.ts is an AC test/);
  symlinkSync(join(root, AC_TEST), join(root, 'test/alias.ts'));
  denies(edit(root, join(root, 'test/alias.ts')), /^test\/cart\.test\.ts is an AC test/);
});

test('the lock holds only while the unit builds with a record under its current approval', () => {
  const root = locked();
  write(root, SPEC, read(root, SPEC).replace('when an item is added', 'when an item is added or removed'));
  cli(root, 'set', 'M-001', 'defined', '--approve');
  allows(edit(root, join(root, AC_TEST)));
  cli(root, 'set', 'M-001', 'building');
  allows(edit(root, join(root, AC_TEST)));
  const done = locked();
  write(done, SPEC, read(done, SPEC).replace('status: building', 'status: done'));
  allows(edit(done, join(done, AC_TEST)));
});

test('bad input fails open: bad JSON, no git, no .specstral/', () => {
  const root = locked();
  allows(hookRaw('{not json', root));
  allows(hookRaw('', root));
  allows(hookRaw('null', root));
  allows(hookRaw(JSON.stringify({ cwd: root, tool_name: 'Edit', tool_input: {} }), root));
  allows(hookRaw(JSON.stringify({ cwd: root, tool_name: 'Edit', tool_input: { file_path: 7 } }), root));
  const noGit = project('default_branch: main\n', { git: false });
  write(noGit, AC_TEST, '// M-001.AC-01\n');
  allows(edit(noGit, join(noGit, AC_TEST)));
  const empty = tempDir();
  allows(edit(empty, join(empty, AC_TEST)));
});

test('a path in another case resolves to the AC test file on a case-insensitive file system', (t) => {
  const root = locked();
  if (!existsSync(join(root, 'test/CART.test.ts'))) return t.skip('case-sensitive file system');
  denies(edit(root, join(root, 'test/CART.test.ts')), /^test\/cart\.test\.ts is an AC test/);
  denies(edit(root, join(root, 'TEST/cart.test.ts')), /^test\/cart\.test\.ts is an AC test/);
});
