import assert from 'node:assert/strict';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { chmodSync, mkdtempSync, mkdirSync, readdirSync, writeFileSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CLI = join(ROOT, 'src/cli.ts');

export interface RunResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

export function run(args: string[], cwd = ROOT, env: Record<string, string> = {}, input = ''): RunResult {
  const result = spawnSync(process.execPath, [CLI, ...args], { cwd, encoding: 'utf8', env: { ...process.env, ...env }, input });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

export function runAsync(args: string[], cwd: string): Promise<RunResult> {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [CLI, ...args], { cwd });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d: Buffer) => (stdout += d.toString()));
    child.stderr.on('data', (d: Buffer) => (stderr += d.toString()));
    child.on('close', (status) => resolve({ status, stdout, stderr }));
  });
}

export function sh(cwd: string, ...args: string[]): string {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

// The temp folders of this test file. They are removed when its process exits, also after a
// failed test, so a run leaves nothing in the OS temp dir.
const created: string[] = [];
process.on('exit', () => {
  for (const dir of created) {
    try {
      rmSync(dir, { recursive: true, force: true });
    } catch {
      // A test sealed a folder at mode 000: make each folder writable again, then retry.
      unseal(dir);
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

function unseal(dir: string): void {
  chmodSync(dir, 0o700);
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) unseal(join(dir, entry.name));
  }
}

export function tempDir(prefix = 'specstral-test-'): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), prefix)));
  created.push(dir);
  return dir;
}

export function write(root: string, path: string, content: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
}

export function read(root: string, path: string): string {
  return readFileSync(join(root, path), 'utf8');
}

// A git repo on main with .specstral/config.yaml and one commit.
export function project(config = 'default_branch: main\ndefault_rigor: lean\n', options: { git?: boolean } = {}): string {
  const root = tempDir();
  if (config !== '') write(root, '.specstral/config.yaml', config);
  if (options.git === false) return root;
  sh(root, 'init', '-q', '-b', 'main');
  sh(root, 'config', 'user.email', 'test@example.com');
  sh(root, 'config', 'user.name', 'Test');
  sh(root, 'config', 'commit.gpgsign', 'false');
  sh(root, 'add', '-A');
  sh(root, 'commit', '-q', '--allow-empty', '-m', 'chore: init');
  return root;
}

// A check output with no error, and no warning other than the empty sections and template
// comments of an unfilled template or a draft.
export function onlyLeftovers(stdout: string): void {
  const lines = stdout.trim().split('\n');
  assert.match(lines.at(-1) ?? '', /^check: 0 errors, \d+ warnings$/, stdout);
  for (const line of lines.slice(0, -1)) assert.match(line, /^warn \S+ (empty-section|template-comment): /, stdout);
}

export function commitAll(root: string, message = 'chore: update'): void {
  sh(root, 'add', '-A');
  sh(root, 'commit', '-q', '--allow-empty', '-m', message);
}

// Workspace mode (M-014): a client repo in dir, a git repo of its own on main, with one commit
// unless commit is false.
export function clientRepo(dir: string, commit = true): void {
  mkdirSync(dir, { recursive: true });
  sh(dir, 'init', '-q', '-b', 'main');
  sh(dir, 'config', 'user.email', 'client@example.com');
  sh(dir, 'config', 'user.name', 'Client');
  sh(dir, 'config', 'commit.gpgsign', 'false');
  if (!commit) return;
  write(dir, 'src/app.ts', 'export const total = (a: number, b: number) => a + b;\n');
  sh(dir, 'add', '-A');
  sh(dir, 'commit', '-q', '-m', 'feat: add the app');
}

// Adds the workspace: key to the config.yaml of a project.
export function workspaceKey(root: string, path: string): void {
  write(root, '.specstral/config.yaml', `${read(root, '.specstral/config.yaml')}workspace: ${path}\n`);
}

// Adds a line to the root .gitignore and commits it.
export function ignore(root: string, entry: string): void {
  let text = '';
  try {
    text = read(root, '.gitignore');
  } catch {
    // No .gitignore yet.
  }
  write(root, '.gitignore', `${text}${entry}\n`);
  commitAll(root, 'chore: ignore a folder');
}

// The broken workspaces of M-014.AC-02, each named by its problem. build() turns a project into one
// and returns the workspace path of its config.yaml.
export interface BrokenWorkspace {
  name: string;
  problem: RegExp;
  build(root: string): string;
}

export const BROKEN_WORKSPACES: BrokenWorkspace[] = [
  {
    name: 'the folder is missing',
    problem: /missing/i,
    build(root) {
      workspaceKey(root, 'workspace/');
      ignore(root, 'workspace/');
      return 'workspace/';
    },
  },
  {
    name: 'the folder is not a git repo of its own',
    problem: /not a git repo/i,
    build(root) {
      workspaceKey(root, 'workspace/');
      ignore(root, 'workspace/');
      write(root, 'workspace/src/app.ts', 'export const x = 1;\n');
      return 'workspace/';
    },
  },
  {
    name: 'the root does not ignore the folder',
    problem: /not ignored/i,
    build(root) {
      workspaceKey(root, 'workspace/');
      commitAll(root, 'chore: name the workspace');
      clientRepo(join(root, 'workspace'));
      return 'workspace/';
    },
  },
  {
    name: 'the root tracks a file in the folder',
    problem: /track/i,
    build(root) {
      write(root, 'workspace/readme.md', '# Client\n');
      commitAll(root, 'docs: add the client readme');
      workspaceKey(root, 'workspace/');
      ignore(root, 'workspace/');
      clientRepo(join(root, 'workspace'));
      return 'workspace/';
    },
  },
];

// Workspace paths that config.yaml may not name (M-014 scope): absolute, outside the project, the
// root, and in .specstral/. Each other check would pass: the folder holds an ignored repo of its own
// where it can. Each problem names the invalid path and its kind, so a removed check of one kind
// (which then reports a later problem, as "folder missing") fails.
export const INVALID_WORKSPACES: BrokenWorkspace[] = [
  {
    name: 'an absolute path',
    problem: /invalid[^\n]*absolute/i,
    build(root) {
      const outside = tempDir();
      clientRepo(outside);
      workspaceKey(root, outside);
      return outside;
    },
  },
  {
    name: 'a path that leaves the project',
    problem: /invalid[^\n]*(leaves|outside)/i,
    build(root) {
      workspaceKey(root, '../x');
      return '../x';
    },
  },
  {
    name: 'the project root',
    problem: /invalid[^\n]*root/i,
    build(root) {
      workspaceKey(root, '.');
      return '.';
    },
  },
  {
    name: 'a folder in .specstral/',
    problem: /invalid[^\n]*\.specstral/i,
    build(root) {
      workspaceKey(root, '.specstral/x');
      ignore(root, '.specstral/x/');
      clientRepo(join(root, '.specstral/x'));
      return '.specstral/x';
    },
  },
];

// A regex source that matches the text as it is.
export function literal(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
}

// A gh stub on PATH (M-015): a `gh` command in a temp folder. It logs each call (its arguments
// and its working folder) as one JSON line, and answers `gh pr view` with the fields that
// --json asks for, from the pull request that answer() sets; `gh auth status` exits 0; any other
// call fails with exit 1, as gh does without a known GitHub repo. Pass env to run().
export interface GhCall {
  args: string[];
  cwd: string;
}

export interface GhStub {
  env: Record<string, string>;
  answer(pr: Record<string, unknown>): void;
  calls(): GhCall[];
}

export function ghStub(): GhStub {
  const dir = tempDir('specstral-gh-');
  const log = join(dir, 'calls.jsonl');
  const pr = join(dir, 'pr.json');
  const script = join(dir, 'gh.cjs');
  writeFileSync(
    script,
    `const fs = require('node:fs');
const args = process.argv.slice(2);
fs.appendFileSync(${JSON.stringify(log)}, JSON.stringify({ args, cwd: process.cwd() }) + '\\n');
if (args[0] === 'auth' && args[1] === 'status') process.exit(0);
if (args[0] === 'pr' && args[1] === 'view' && fs.existsSync(${JSON.stringify(pr)})) {
  const answer = JSON.parse(fs.readFileSync(${JSON.stringify(pr)}, 'utf8'));
  const at = args.findIndex((a) => a === '--json' || a.startsWith('--json='));
  const list = at < 0 ? '' : args[at].startsWith('--json=') ? args[at].slice(7) : (args[at + 1] ?? '');
  const fields = list === '' ? Object.keys(answer) : list.split(',');
  process.stdout.write(JSON.stringify(Object.fromEntries(fields.filter((f) => f in answer).map((f) => [f, answer[f]]))) + '\\n');
  process.exit(0);
}
process.stderr.write('gh stub: no answer for: ' + args.join(' ') + '\\n');
process.exit(1);
`,
  );
  mkdirSync(join(dir, 'bin'));
  writeFileSync(join(dir, 'bin/gh'), `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(script)} "$@"\n`);
  chmodSync(join(dir, 'bin/gh'), 0o755);
  return {
    env: { PATH: `${join(dir, 'bin')}:${process.env.PATH ?? ''}` },
    answer: (answer) => writeFileSync(pr, JSON.stringify(answer)),
    calls: () => {
      try {
        return readFileSync(log, 'utf8').trim().split('\n').filter((l) => l !== '').map((l) => JSON.parse(l) as GhCall);
      } catch {
        return [];
      }
    },
  };
}
