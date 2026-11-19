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
