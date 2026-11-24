import { realpathSync, statSync } from 'node:fs';
import { isAbsolute, join, posix, relative } from 'node:path';
import { git, gitBytes, gitLines, gitPrefix, type GitResult } from './git.ts';
import { field } from './markdown.ts';
import type { Project } from './project.ts';

// The one reader of the `workspace:` key (.specstral/architecture/workspace.md ## CLI). `status`,
// `check`, `quote`, and `target` call it, so they agree on what a broken workspace is. It only reads:
// no git call here writes into the root or the client repo.

// A git read in the client repo (.specstral/architecture/workspace.md ## Layout): it runs no
// command of the client's git config. No core.fsmonitor command, and each filter driver that
// the config names gets no clean, smudge, or process command (a status re-hashes a stat-dirty
// file through it). --no-optional-locks: status writes no index refresh there.
export function clientGit(dir: string, args: string[]): GitResult {
  return git(dir, ['-c', 'core.fsmonitor=false', '--no-optional-locks', ...args], undefined, noFilters(dir));
}

// The raw stdout bytes of a client git read in the same form (cat-file --batch).
export function clientGitBytes(dir: string, args: string[], input: string): Buffer {
  return gitBytes(dir, ['-c', 'core.fsmonitor=false', '--no-optional-locks', ...args], input, noFilters(dir));
}

// The first bytes of a client git read in the same form (a blob's binary check).
export function clientGitPrefix(dir: string, args: string[], max: number): Buffer {
  return gitPrefix(dir, ['-c', 'core.fsmonitor=false', '--no-optional-locks', ...args], max, noFilters(dir));
}

const filterEnvs =new Map<string, NodeJS.ProcessEnv>();

// The environment that overrides each filter driver of the client config. `git config` only
// reads the config, includes too, and runs nothing. GIT_CONFIG_KEY_<n> takes the name as it is,
// also a driver name with "=", which `git -c` would split; the user's own entries stay first.
function noFilters(dir: string): NodeJS.ProcessEnv {
  const cached = filterEnvs.get(dir);
  if (cached) return cached;
  const keys = git(dir, ['config', '--get-regexp', '-z', '--name-only', '^filter\\..+\\.[^.]+$']).stdout.split('\0');
  const drivers = new Set(keys.filter((k) => k !== '').map((k) => k.slice('filter.'.length, k.lastIndexOf('.'))));
  const env: NodeJS.ProcessEnv = { ...process.env };
  let n = Number(env.GIT_CONFIG_COUNT ?? 0) || 0;
  for (const driver of drivers) {
    for (const [name, value] of [['clean', ''], ['smudge', ''], ['process', ''], ['required', 'false']]) {
      env[`GIT_CONFIG_KEY_${n}`] = `filter.${driver}.${name}`;
      env[`GIT_CONFIG_VALUE_${n}`] = value;
      n++;
    }
  }
  env.GIT_CONFIG_COUNT = String(n);
  filterEnvs.set(dir, env);
  return env;
}

export type ProblemKind = 'invalid' | 'missing' | 'not-repo' | 'not-ignored' | 'tracked';

export interface Workspace {
  // The value of the key, as config.yaml writes it; the raw text of a value that is not one path.
  path: string;
  // The line of the key in config.yaml.
  line: number;
  // The absolute folder; empty for an invalid path.
  dir: string;
  // The first problem, in the order of .specstral/architecture/workspace.md ## CLI.
  problem?: { kind: ProblemKind; text: string };
}

// The reason a path is not a valid workspace path (.specstral/architecture/workspace.md ## Layout);
// rel is the path normalized, with no trailing slash.
function invalidReason(path: string, rel: string): string | undefined {
  if (path.trim() === '') return 'invalid path: empty';
  if (posix.isAbsolute(path)) return 'invalid path: absolute, not relative to the project';
  if (rel === '..' || rel.startsWith('../')) return 'invalid path: it leaves the project';
  if (rel === '.') return 'invalid path: the project root';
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

// The first line of a git error, without its "fatal: " prefix.
function gitError(result: GitResult): string {
  return (result.stderr.trim().split('\n')[0] ?? '').replace(/^(fatal|error): /, '');
}

// The workspace of config.yaml, or undefined when the key is not set (workspace mode off). A key
// line that the parser rejects is an invalid path, never the mode off.
export function readWorkspace(project: Project): Workspace | undefined {
  const config = project.config();
  const index = config ? config.lines.findIndex((l) => l.startsWith('workspace:')) : -1;
  if (!config || index < 0) return undefined;
  const key = field(config, 'workspace');
  const line = index + 1;
  const block = config.lines.slice(line, key?.lastLine ?? line).map((l) => l.trim()).filter((l) => l !== '' && !l.startsWith('#'));
  const raw = (config.lines[index] ?? '').slice('workspace:'.length).trim() || block.join(' ');
  const error = config.yamlErrors.find((e) => e.line === line);
  if (!key || error) {
    const text = `invalid path: ${(error?.message ?? 'not a single value').replace(/^workspace: /, '')}`;
    return { path: raw, line, dir: '', problem: { kind: 'invalid', text } };
  }
  if (typeof key.value !== 'string') return { path: raw, line, dir: '', problem: { kind: 'invalid', text: 'invalid path: not a single value' } };
  const path = key.value;
  const rel = posix.normalize(path).replace(/\/+$/, '');
  const invalid = invalidReason(path, rel);
  if (invalid) return { path, line, dir: '', problem: { kind: 'invalid', text: invalid } };
  const ws: Workspace = { path, line, dir: join(project.root, rel) };
  if (!isDir(ws.dir)) return { ...ws, problem: { kind: 'missing', text: 'folder missing' } };
  const top = clientGit(ws.dir, ['rev-parse', '--show-toplevel']);
  if (!top.ok || real(top.stdout.trim()) !== real(ws.dir)) return { ...ws, problem: { kind: 'not-repo', text: 'not a git repo of its own' } };
  // --no-index: a file that the root tracks in the folder would make the folder "not ignored",
  // and that case has its own problem below. The trailing slash matches a "<path>/" entry. Exit
  // 1 is "not ignored"; another failure is named as it is.
  const ignored = git(project.root, ['check-ignore', '-q', '--no-index', `${rel}/`]);
  if (!ignored.ok) {
    const text = ignored.code === 1 ? 'not ignored by the root' : `git check-ignore failed in the root: ${gitError(ignored)}`;
    return { ...ws, problem: { kind: 'not-ignored', text } };
  }
  const tracked = gitLines(project.root, ['--literal-pathspecs', 'ls-files', '--', rel]);
  if (tracked.length > 0) {
    const files = tracked.length === 1 ? '1 file' : `${tracked.length} files`;
    return { ...ws, problem: { kind: 'tracked', text: `the root tracks ${files} in it (${tracked[0]})` } };
  }
  return ws;
}

// The git state of a valid client repo: its branch or detached commit, and its changed files;
// a failed git status leaves the count unknown.
function workspaceState(ws: Workspace): string {
  const branch = clientGit(ws.dir, ['symbolic-ref', '--quiet', '--short', 'HEAD']);
  const at = branch.ok ? `branch ${branch.stdout.trim()}` : `detached ${clientGit(ws.dir, ['rev-parse', '--short', 'HEAD']).stdout.trim()}`;
  // --ignore-submodules=dirty: the work tree of a submodule needs a git status there, under
  // the submodule's own config; a new submodule commit still counts.
  const status = clientGit(ws.dir, ['status', '--porcelain', '--ignore-submodules=dirty']);
  if (!status.ok) return `${at}, changed files unknown (git status failed: ${gitError(status)})`;
  const changed = status.stdout.split('\n').filter((l) => l !== '').length;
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

// The path of a file below a client repo that has its own git repo, from the client root;
// undefined for a file outside the workspace path.
export function clientPath(ws: Workspace, root: string, file: string): string | undefined {
  if (ws.problem?.kind === 'invalid') return undefined;
  const rel = relative(ws.dir, join(root, file));
  if (rel === '' || rel === '..' || rel.startsWith('../') || isAbsolute(rel)) return undefined;
  return rel;
}
