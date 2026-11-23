import { realpathSync, statSync } from 'node:fs';
import { isAbsolute, join, posix, relative, sep } from 'node:path';
import { git, gitLines, type GitResult } from './git.ts';
import { field } from './markdown.ts';
import type { Project } from './project.ts';

// The one reader of the `workspace:` key (.specstral/architecture/workspace.md ## CLI). `status`,
// `check`, and `quote` call it, so the three agree on what a broken workspace is. It only reads:
// no git call here writes into the root or the client repo.

// A git read in the client repo (.specstral/architecture/workspace.md ## Layout). No client
// core.fsmonitor command runs, and --no-optional-locks: status writes no index refresh there.
export function clientGit(dir: string, args: string[]): GitResult {
  return git(dir, ['-c', 'core.fsmonitor=false', '--no-optional-locks', ...args]);
}

export type ProblemKind = 'invalid' | 'missing' | 'not-repo' | 'not-ignored' | 'tracked';

export interface Workspace {
  // The value of the key, as config.yaml writes it.
  path: string;
  // The line of the key in config.yaml.
  line: number;
  // The folder from the root, with "/" and no trailing slash; empty for an invalid path.
  rel: string;
  // The absolute folder; empty for an invalid path.
  dir: string;
  // The first problem, in the order of .specstral/architecture/workspace.md ## CLI.
  problem?: { kind: ProblemKind; text: string };
}

// The reason a path is not a valid workspace path (.specstral/architecture/workspace.md ## Layout).
function invalidReason(path: string): string | undefined {
  if (path.trim() === '') return 'invalid path: empty';
  if (isAbsolute(path) || posix.isAbsolute(path)) return 'invalid path: absolute, not relative to the project';
  const rel = posix.normalize(path.replaceAll('\\', '/')).replace(/\/+$/, '');
  if (rel === '..' || rel.startsWith('../')) return 'invalid path: it leaves the project';
  if (rel === '.' || rel === '') return 'invalid path: the project root';
  if (rel === '.specstral' || rel.startsWith('.specstral/')) return 'invalid path: .specstral/ or a folder in it';
  return undefined;
}

function real(path: string): string {
  try {
    return realpathSync(path);
  } catch {
    return path;
  }
}

function isDir(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

// The workspace of config.yaml, or undefined when the key is not set (workspace mode off).
export function readWorkspace(project: Project): Workspace | undefined {
  const config = project.config();
  const key = config && field(config, 'workspace');
  if (!key) return undefined;
  const path = typeof key.value === 'string' ? key.value : '';
  const ws: Workspace = { path, line: key.line, rel: '', dir: '' };
  const invalid = typeof key.value === 'string' ? invalidReason(path) : 'invalid path: not a single value';
  if (invalid) return { ...ws, problem: { kind: 'invalid', text: invalid } };
  ws.rel = posix.normalize(path.replaceAll('\\', '/')).replace(/\/+$/, '');
  ws.dir = join(project.root, ...ws.rel.split('/'));
  if (!isDir(ws.dir)) return { ...ws, problem: { kind: 'missing', text: 'folder missing' } };
  const top = clientGit(ws.dir, ['rev-parse', '--show-toplevel']);
  if (!top.ok || real(top.stdout.trim()) !== real(ws.dir)) return { ...ws, problem: { kind: 'not-repo', text: 'not a git repo of its own' } };
  // --no-index: a file that the root tracks in the folder would make the folder "not ignored",
  // and that case has its own problem below. The trailing slash matches a "<path>/" entry.
  if (!git(project.root, ['check-ignore', '-q', '--no-index', `${ws.rel}/`]).ok) {
    return { ...ws, problem: { kind: 'not-ignored', text: 'not ignored by the root' } };
  }
  const tracked = gitLines(project.root, ['--literal-pathspecs', 'ls-files', '--', ws.rel]);
  if (tracked.length > 0) {
    const files = tracked.length === 1 ? '1 file' : `${tracked.length} files`;
    return { ...ws, problem: { kind: 'tracked', text: `the root tracks ${files} in it (${tracked[0]})` } };
  }
  return ws;
}

// The git state of a valid client repo: its branch or detached commit, and its changed files.
export function workspaceState(ws: Workspace): string {
  const branch = clientGit(ws.dir, ['symbolic-ref', '--quiet', '--short', 'HEAD']);
  const at = branch.ok ? `branch ${branch.stdout.trim()}` : `detached ${clientGit(ws.dir, ['rev-parse', '--short', 'HEAD']).stdout.trim()}`;
  const status = clientGit(ws.dir, ['status', '--porcelain']);
  const changed = status.ok ? status.stdout.split('\n').filter((l) => l !== '').length : 0;
  return `${at}, ${changed === 0 ? 'clean' : `${changed} changed files`}`;
}

// The `status` line: `Workspace <path>: <state>`, or `Workspace <path>: <problem>`.
export function workspaceLine(ws: Workspace): string {
  return `Workspace ${ws.path}: ${ws.problem ? ws.problem.text : workspaceState(ws)}`;
}

// True when dir is the client repo folder of the workspace (.specstral/architecture/workspace.md ## CLI).
export function isClient(ws: Workspace | undefined, dir: string): boolean {
  return ws !== undefined && ws.dir !== '' && real(ws.dir) === real(dir);
}

// The path of a file below a client repo that has its own git repo, from the client root with
// "/"; undefined for a file outside the workspace path.
export function clientPath(ws: Workspace, root: string, file: string): string | undefined {
  if (ws.problem?.kind === 'invalid') return undefined;
  const rel = relative(ws.dir, join(root, file));
  if (rel === '' || rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) return undefined;
  return rel.split(sep).join('/');
}
