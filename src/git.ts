import { spawnSync } from 'node:child_process';
import { refuse } from './issues.ts';

export interface GitResult {
  ok: boolean;
  // The exit code; null when a signal ended git.
  code: number | null;
  stdout: string;
  stderr: string;
}

// The config of every `git log` read (.specstral/architecture/git.md ## Commits): a signature check
// runs gpg.program, and its text comes before the --format output.
export const NO_SIGNATURE = ['-c', 'log.showSignature=false'];

export function git(cwd: string, args: string[], input?: string, env?: NodeJS.ProcessEnv): GitResult {
  const result = spawnSync('git', args, { cwd, encoding: 'utf8', input, env, maxBuffer: 256 * 1024 * 1024 });
  // A spawn error (git missing, output over maxBuffer) would give partial output.
  if (result.error) throw refuse('git', `git ${args[0]} failed: ${result.error.message}.`, 'check that git works in this folder.');
  return { ok: result.status === 0, code: result.status, stdout: result.stdout ?? '', stderr: result.stderr ?? '' };
}

// The raw stdout bytes, for output with byte counts (cat-file --batch).
export function gitBytes(cwd: string, args: string[], input: string, env?: NodeJS.ProcessEnv): Buffer {
  const result = spawnSync('git', args, { cwd, input, env, maxBuffer: 256 * 1024 * 1024 });
  if (result.error) throw refuse('git', `git ${args[0]} failed: ${result.error.message}.`, 'check that git works in this folder.');
  return result.status === 0 ? result.stdout : Buffer.alloc(0);
}

// The blobs of a cat-file --batch output, in input order; a missing one is empty.
export function batchBlobs(out: Buffer): Buffer[] {
  const blobs: Buffer[] = [];
  let at = 0;
  while (at < out.length) {
    const end = out.indexOf(10, at);
    if (end < 0) break;
    const header = out.subarray(at, end).toString('utf8').split(' ');
    if (header[1] === 'missing' || header.length < 3) {
      blobs.push(Buffer.alloc(0));
      at = end + 1;
      continue;
    }
    const size = Number(header[2]);
    blobs.push(out.subarray(end + 1, end + 1 + size));
    at = end + 1 + size + 1;
  }
  return blobs;
}

// The first max bytes of stdout, or fewer: git is stopped once its output passes max, so a read of
// a large blob holds at most max bytes and one pipe chunk in memory.
export function gitPrefix(cwd: string, args: string[], max: number, env?: NodeJS.ProcessEnv): Buffer {
  const result = spawnSync('git', args, { cwd, env, maxBuffer: max });
  const stopped = (result.error as NodeJS.ErrnoException | undefined)?.code === 'ENOBUFS';
  if (result.error && !stopped) throw refuse('git', `git ${args[0]} failed: ${result.error.message}.`, 'check that git works in this folder.');
  return stopped || result.status === 0 ? (result.stdout ?? Buffer.alloc(0)).subarray(0, max) : Buffer.alloc(0);
}

export function gitLines(cwd: string, args: string[]): string[] {
  const result = git(cwd, args);
  return result.ok ? result.stdout.split('\n').filter((l) => l !== '') : [];
}

export function isRepo(cwd: string): boolean {
  return git(cwd, ['rev-parse', '--is-inside-work-tree']).stdout.trim() === 'true';
}

export function topLevel(cwd: string): string | undefined {
  const result = git(cwd, ['rev-parse', '--show-toplevel']);
  return result.ok ? result.stdout.trim() : undefined;
}

export function commonDir(cwd: string): string {
  const result = git(cwd, ['rev-parse', '--path-format=absolute', '--git-common-dir']);
  if (!result.ok || result.stdout.trim() === '') throw refuse('git', 'cannot find the git common dir for the ID lock.', 'use git 2.31 or later.');
  return result.stdout.trim();
}

export function currentBranch(cwd: string): string | undefined {
  const result = git(cwd, ['symbolic-ref', '--quiet', '--short', 'HEAD']);
  return result.ok ? result.stdout.trim() : undefined;
}

export function head(cwd: string): string | undefined {
  const result = git(cwd, ['rev-parse', '--verify', '--quiet', 'HEAD']);
  return result.ok ? result.stdout.trim() : undefined;
}

export function worktrees(cwd: string): string[] {
  return gitLines(cwd, ['worktree', 'list', '--porcelain'])
    .filter((l) => l.startsWith('worktree '))
    .map((l) => l.slice('worktree '.length));
}

// The configured default branch, else origin's HEAD, else init.defaultBranch, else main.
export function defaultBranch(cwd: string, configured: string | undefined): string {
  if (configured) return configured;
  const origin = git(cwd, ['symbolic-ref', '--quiet', '--short', 'refs/remotes/origin/HEAD']);
  if (origin.ok) return origin.stdout.trim().replace(/^origin\//, '');
  const init = git(cwd, ['config', '--get', 'init.defaultBranch']);
  return init.ok && init.stdout.trim() !== '' ? init.stdout.trim() : 'main';
}

// Local branches not merged into the default branch. All local branches when it does not exist yet.
export function unmergedBranches(cwd: string, base: string): string[] {
  const exists = git(cwd, ['rev-parse', '--verify', '--quiet', `refs/heads/${base}`]).ok;
  const args = exists ? ['branch', '--format=%(refname:short)', '--no-merged', base] : ['branch', '--format=%(refname:short)'];
  return gitLines(cwd, args).filter((b) => b !== base);
}
